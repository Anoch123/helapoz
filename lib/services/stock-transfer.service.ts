
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireShopPermission } from "./require-shop-permission.service";

type TransferStatus =
  | "DRAFT"
  | "IN_TRANSIT"
  | "COMPLETED"
  | "CANCELLED";

type TransferListFilters = {
  status?: TransferStatus;
  locationId?: string;
  sourceLocationId?: string;
  destinationLocationId?: string;
  search?: string;
  limit?: number;
  offset?: number;
};

type CreateTransferInput = {
  sourceLocationId?: string;
  destinationLocationId: string;
  notes?: string | null;
};

type TransferItemInput = {
  variantId: string;
  quantity: string | number;
};

export class StockTransferError extends Error {
  status: number;
  code: string;

  constructor(
    message: string,
    status = 400,
    code = "STOCK_TRANSFER_ERROR",
  ) {
    super(message);
    this.name = "StockTransferError";
    this.status = status;
    this.code = code;
  }
}

function handleDatabaseError(error: {
  message?: string;
  code?: string;
}) {
  if (error.code === "23505") {
    throw new StockTransferError(
      "This product variant already exists in the transfer.",
      409,
      "DUPLICATE_TRANSFER_ITEM",
    );
  }

  if (error.code === "23503") {
    throw new StockTransferError(
      "The selected inventory record is no longer available.",
      400,
      "INVALID_INVENTORY_REFERENCE",
    );
  }

  // Do not expose raw database errors to API consumers.
  console.error("Stock transfer database operation failed:", {
    code: error.code,
  });

  throw new StockTransferError(
    "Unable to complete the stock transfer operation.",
    500,
    "STOCK_TRANSFER_DATABASE_ERROR",
  );
}

function isValidUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function validateQuantity(value: string | number): string {
  const quantity = String(value).trim();

  if (!/^(?:\d+\.?\d*|\.\d+)$/.test(quantity)) {
    throw new StockTransferError(
      "Enter a valid transfer quantity.",
    );
  }

  const [integer = "0", fraction = ""] = quantity.split(".");

  if (!/[1-9]/.test(quantity)) {
    throw new StockTransferError(
      "Transfer quantity must be greater than zero.",
    );
  }

  if (fraction.length > 4) {
    throw new StockTransferError(
      "Transfer quantity cannot have more than 4 decimal places.",
    );
  }

  if (integer.replace(/^0+/, "").length > 14) {
    throw new StockTransferError(
      "Transfer quantity is too large.",
    );
  }

  return quantity;
}

function validateNotes(notes?: string | null) {
  if (notes && notes.length > 1000) {
    throw new StockTransferError(
      "Notes cannot exceed 1000 characters.",
    );
  }

  return notes?.trim() || null;
}

function validateLocationIds(
  sourceLocationId: string,
  destinationLocationId: string,
) {
  if (
    !isValidUuid(sourceLocationId) ||
    !isValidUuid(destinationLocationId)
  ) {
    throw new StockTransferError(
      "Invalid source or destination inventory location.",
    );
  }

  if (sourceLocationId === destinationLocationId) {
    throw new StockTransferError(
      "Source and destination locations must be different.",
    );
  }
}

async function getActiveLocation(
  admin: ReturnType<typeof createAdminClient>,
  shopId: string,
  locationId: string,
) {
  const { data, error } = await admin
    .from("inventory_locations")
    .select("id, name, location_code, is_default")
    .eq("id", locationId)
    .eq("shop_id", shopId)
    .eq("status", "ACTIVE")
    .maybeSingle();

  if (error) handleDatabaseError(error);

  if (!data) {
    throw new StockTransferError(
      "The selected inventory location is unavailable or inactive.",
      400,
      "INVENTORY_LOCATION_UNAVAILABLE",
    );
  }

  return data;
}

/**
 * Get active locations and inventory-tracked variants
 * for creating or editing a stock transfer.
 */
export async function getStockTransferOptions() {
  const context = await requireShopPermission(
    "inventory.transfers.manage",
  );

  const admin = createAdminClient();

  const { data: locations, error: locationsError } = await admin
    .from("inventory_locations")
    .select("id, name, location_code, is_default")
    .eq("shop_id", context.shopId)
    .eq("status", "ACTIVE")
    .order("is_default", { ascending: false })
    .order("name");

  if (locationsError) handleDatabaseError(locationsError);

  const { data: items, error: itemsError } = await admin
    .from("catalogue_items")
    .select("id, name")
    .eq("shop_id", context.shopId)
    .eq("status", "ACTIVE")
    .eq("track_inventory", true)
    .neq("item_type", "SERVICE")
    .order("name");

  if (itemsError) handleDatabaseError(itemsError);

  const itemIds = (items ?? []).map((item) => item.id);

  if (itemIds.length === 0) {
    return {
      locations: locations ?? [],
      variants: [],
    };
  }

  const { data: variants, error: variantsError } = await admin
    .from("catalogue_variants")
    .select("id, item_id, variant_name, sku, unit_id")
    .eq("shop_id", context.shopId)
    .eq("status", "ACTIVE")
    .in("item_id", itemIds)
    .order("variant_name");

  if (variantsError) handleDatabaseError(variantsError);

  const unitIds = [
    ...new Set((variants ?? []).map((variant) => variant.unit_id)),
  ];

  const { data: units, error: unitsError } =
    unitIds.length > 0
      ? await admin
          .from("measurement_units")
          .select("id, name, symbol")
          .in("id", unitIds)
          .eq("is_active", true)
          .or(`shop_id.is.null,shop_id.eq.${context.shopId}`)
      : { data: [], error: null };

  if (unitsError) handleDatabaseError(unitsError);

  const itemMap = new Map(
    (items ?? []).map((item) => [item.id, item]),
  );

  const unitMap = new Map(
    (units ?? []).map((unit) => [unit.id, unit]),
  );

  return {
    locations: locations ?? [],
    variants: (variants ?? []).map((variant) => {
      const item = itemMap.get(variant.item_id);
      const unit = unitMap.get(variant.unit_id);

      return {
        id: variant.id,
        itemId: variant.item_id,
        itemName: item?.name ?? "Unknown product",
        variantName: variant.variant_name,
        sku: variant.sku,
        baseUnit: unit ?? null,
        canTransfer: Boolean(unit),
        unavailableReason: unit
          ? null
          : "The base measurement unit is unavailable.",
      };
    }),
  };
}

/**
 * Create a draft stock transfer.
 * Defaults the source to the user's active inventory location.
 */
export async function createStockTransfer(
  input: CreateTransferInput,
) {
  const context = await requireShopPermission(
    "inventory.transfers.manage",
  );

  const sourceLocationId =
    input.sourceLocationId ||
    context.membership.activeInventoryLocationId;

  if (!sourceLocationId) {
    throw new StockTransferError(
      "Select an active inventory location before creating a transfer.",
      400,
      "ACTIVE_LOCATION_REQUIRED",
    );
  }

  validateLocationIds(
    sourceLocationId,
    input.destinationLocationId,
  );

  const notes = validateNotes(input.notes);
  const admin = createAdminClient();

  const [sourceLocation, destinationLocation] =
    await Promise.all([
      getActiveLocation(
        admin,
        context.shopId,
        sourceLocationId,
      ),
      getActiveLocation(
        admin,
        context.shopId,
        input.destinationLocationId,
      ),
    ]);

  const { data, error } = await admin.rpc(
    "create_inventory_transfer",
    {
      p_shop_id: context.shopId,
      p_source_location_id: sourceLocation.id,
      p_destination_location_id: destinationLocation.id,
      p_created_by: context.userId,
      p_notes: notes,
    },
  );

  if (error) handleDatabaseError(error);

  return {
    transfer: data,
    sourceLocation,
    destinationLocation,
  };
}

/**
 * List shop transfers with optional filters.
 *
 * locationId returns transfers where the selected location
 * is either the source or destination.
 */
export async function getStockTransfers(
  filters: TransferListFilters = {},
) {
  const context = await requireShopPermission(
    "inventory.view",
  );

  const admin = createAdminClient();

  if (
    filters.locationId &&
    !isValidUuid(filters.locationId)
  ) {
    throw new StockTransferError(
      "Invalid inventory location.",
    );
  }

  if (
    filters.sourceLocationId &&
    !isValidUuid(filters.sourceLocationId)
  ) {
    throw new StockTransferError(
      "Invalid source inventory location.",
    );
  }

  if (
    filters.destinationLocationId &&
    !isValidUuid(filters.destinationLocationId)
  ) {
    throw new StockTransferError(
      "Invalid destination inventory location.",
    );
  }

  const limit = Math.min(
    Math.max(filters.limit ?? 20, 1),
    100,
  );

  const offset = Math.max(filters.offset ?? 0, 0);

  const search = filters.search?.trim();

  if (search && search.length > 100) {
    throw new StockTransferError(
      "Search cannot exceed 100 characters.",
    );
  }

  let query = admin
    .from("inventory_transfers")
    .select(
      `
        id,
        shop_id,
        transfer_number,
        source_location_id,
        destination_location_id,
        status,
        notes,
        created_by,
        shipped_by,
        received_by,
        shipped_at,
        completed_at,
        created_at,
        updated_at
      `,
      { count: "exact" },
    )
    .eq("shop_id", context.shopId)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  if (filters.locationId) {
    query = query.or(
      `source_location_id.eq.${filters.locationId},destination_location_id.eq.${filters.locationId}`,
    );
  }

  if (filters.sourceLocationId) {
    query = query.eq(
      "source_location_id",
      filters.sourceLocationId,
    );
  }

  if (filters.destinationLocationId) {
    query = query.eq(
      "destination_location_id",
      filters.destinationLocationId,
    );
  }

  if (search) {
    const safeSearch = search.replace(/[%_\\]/g, "");

    if (safeSearch) {
      query = query.ilike(
        "transfer_number",
        `%${safeSearch}%`,
      );
    }
  }

  const { data, error, count } = await query;

  if (error) handleDatabaseError(error);

  const transfers = data ?? [];

  const locationIds = [
    ...new Set(
      transfers.flatMap((transfer) => [
        transfer.source_location_id,
        transfer.destination_location_id,
      ]),
    ),
  ];

  const { data: locations, error: locationsError } =
    locationIds.length > 0
      ? await admin
          .from("inventory_locations")
          .select("id, name, location_code")
          .eq("shop_id", context.shopId)
          .in("id", locationIds)
      : { data: [], error: null };

  if (locationsError) handleDatabaseError(locationsError);

  const locationMap = new Map(
    (locations ?? []).map((location) => [
      location.id,
      location,
    ]),
  );

  return {
    transfers: transfers.map((transfer) => ({
      ...transfer,
      sourceLocation:
        locationMap.get(transfer.source_location_id) ?? null,
      destinationLocation:
        locationMap.get(transfer.destination_location_id) ?? null,
      direction: filters.locationId
        ? transfer.source_location_id === filters.locationId
          ? "OUTGOING"
          : "INCOMING"
        : null,
    })),
    total: count ?? 0,
    limit,
    offset,
  };
}

/**
 * Get one transfer and its product items.
 */
export async function getStockTransfer(transferId: string) {
  const context = await requireShopPermission(
    "inventory.view",
  );

  if (!isValidUuid(transferId)) {
    throw new StockTransferError("Invalid transfer ID.");
  }

  const admin = createAdminClient();

  const { data: transfer, error } = await admin
    .from("inventory_transfers")
    .select("*")
    .eq("id", transferId)
    .eq("shop_id", context.shopId)
    .maybeSingle();

  if (error) handleDatabaseError(error);

  if (!transfer) {
    throw new StockTransferError(
      "Stock transfer not found.",
      404,
      "TRANSFER_NOT_FOUND",
    );
  }

  const { data: items, error: itemsError } = await admin
    .from("inventory_transfer_items")
    .select("id, variant_id, quantity, created_at")
    .eq("shop_id", context.shopId)
    .eq("transfer_id", transferId)
    .order("created_at");

  if (itemsError) handleDatabaseError(itemsError);

  const locationIds = [
    transfer.source_location_id,
    transfer.destination_location_id,
  ];

  const { data: locations, error: locationsError } = await admin
    .from("inventory_locations")
    .select("id, name, location_code")
    .eq("shop_id", context.shopId)
    .in("id", locationIds);

  if (locationsError) handleDatabaseError(locationsError);

  const locationMap = new Map(
    (locations ?? []).map((location) => [
      location.id,
      location,
    ]),
  );

  const variantIds = [
    ...new Set((items ?? []).map((item) => item.variant_id)),
  ];

  if (variantIds.length === 0) {
    return {
      transfer: {
        ...transfer,
        sourceLocation:
          locationMap.get(transfer.source_location_id) ?? null,
        destinationLocation:
          locationMap.get(transfer.destination_location_id) ?? null,
      },
      items: [],
    };
  }

  const { data: variants, error: variantsError } = await admin
    .from("catalogue_variants")
    .select("id, item_id, variant_name, sku, unit_id")
    .eq("shop_id", context.shopId)
    .in("id", variantIds);

  if (variantsError) handleDatabaseError(variantsError);

  const itemIds = [
    ...new Set((variants ?? []).map((variant) => variant.item_id)),
  ];

  const { data: products, error: productsError } =
    itemIds.length > 0
      ? await admin
          .from("catalogue_items")
          .select("id, name")
          .eq("shop_id", context.shopId)
          .in("id", itemIds)
      : { data: [], error: null };

  if (productsError) handleDatabaseError(productsError);

  const unitIds = [
    ...new Set((variants ?? []).map((variant) => variant.unit_id)),
  ];

  const { data: units, error: unitsError } =
    unitIds.length > 0
      ? await admin
          .from("measurement_units")
          .select("id, name, symbol")
          .in("id", unitIds)
      : { data: [], error: null };

  if (unitsError) handleDatabaseError(unitsError);

  const variantMap = new Map(
    (variants ?? []).map((variant) => [
      variant.id,
      variant,
    ]),
  );

  const productMap = new Map(
    (products ?? []).map((product) => [
      product.id,
      product,
    ]),
  );

  const unitMap = new Map(
    (units ?? []).map((unit) => [
      unit.id,
      unit,
    ]),
  );

  return {
    transfer: {
      ...transfer,
      sourceLocation:
        locationMap.get(transfer.source_location_id) ?? null,
      destinationLocation:
        locationMap.get(transfer.destination_location_id) ?? null,
    },
    items: (items ?? []).map((item) => {
      const variant = variantMap.get(item.variant_id);
      const product = variant
        ? productMap.get(variant.item_id)
        : null;

      return {
        ...item,
        variant: variant
          ? {
              ...variant,
              itemName: product?.name ?? "Unknown product",
              baseUnit: unitMap.get(variant.unit_id) ?? null,
            }
          : null,
      };
    }),
  };
}

/**
 * Add a product variant to a draft transfer.
 */
export async function addStockTransferItem(
  transferId: string,
  input: TransferItemInput,
) {
  const context = await requireShopPermission(
    "inventory.transfers.manage",
  );

  if (
    !isValidUuid(transferId) ||
    !isValidUuid(input.variantId)
  ) {
    throw new StockTransferError(
      "Invalid transfer or product variant ID.",
    );
  }

  const quantity = validateQuantity(input.quantity);
  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "add_inventory_transfer_item",
    {
      p_shop_id: context.shopId,
      p_transfer_id: transferId,
      p_variant_id: input.variantId,
      p_quantity: quantity,
    },
  );

  if (error) handleDatabaseError(error);

  return data;
}

/**
 * Update the quantity of an item in a draft transfer.
 */
export async function updateStockTransferItem(
  transferId: string,
  itemId: string,
  input: { quantity: string | number },
) {
  const context = await requireShopPermission(
    "inventory.transfers.manage",
  );

  if (
    !isValidUuid(transferId) ||
    !isValidUuid(itemId)
  ) {
    throw new StockTransferError(
      "Invalid transfer or transfer item ID.",
    );
  }

  const quantity = validateQuantity(input.quantity);
  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "update_inventory_transfer_item",
    {
      p_shop_id: context.shopId,
      p_transfer_id: transferId,
      p_item_id: itemId,
      p_quantity: quantity,
    },
  );

  if (error) handleDatabaseError(error);

  return data;
}

/**
 * Remove an item from a draft transfer.
 */
export async function removeStockTransferItem(
  transferId: string,
  itemId: string,
) {
  const context = await requireShopPermission(
    "inventory.transfers.manage",
  );

  if (
    !isValidUuid(transferId) ||
    !isValidUuid(itemId)
  ) {
    throw new StockTransferError(
      "Invalid transfer or transfer item ID.",
    );
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "remove_inventory_transfer_item",
    {
      p_shop_id: context.shopId,
      p_transfer_id: transferId,
      p_item_id: itemId,
    },
  );

  if (error) handleDatabaseError(error);

  return data;
}

/**
 * Ship a draft transfer.
 * The database function applies TRANSFER_OUT movements.
 */
export async function shipStockTransfer(transferId: string) {
  const context = await requireShopPermission(
    "inventory.transfers.manage",
  );

  if (!isValidUuid(transferId)) {
    throw new StockTransferError("Invalid transfer ID.");
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "ship_inventory_transfer",
    {
      p_shop_id: context.shopId,
      p_transfer_id: transferId,
      p_shipped_by: context.userId,
    },
  );

  if (error) handleDatabaseError(error);

  return data;
}

/**
 * Receive a transfer only when the currently selected location
 * is the transfer's destination.
 */
export async function completeStockTransfer(
  transferId: string,
) {
  const context = await requireShopPermission(
    "inventory.transfers.manage",
  );

  if (!isValidUuid(transferId)) {
    throw new StockTransferError("Invalid transfer ID.");
  }

  const activeLocationId =
    context.membership.activeInventoryLocationId;

  if (!activeLocationId) {
    throw new StockTransferError(
      "Select the destination inventory location before receiving this transfer.",
      403,
      "ACTIVE_LOCATION_REQUIRED",
    );
  }

  const admin = createAdminClient();

  const { data: transfer, error: transferError } = await admin
    .from("inventory_transfers")
    .select("id, destination_location_id, status")
    .eq("id", transferId)
    .eq("shop_id", context.shopId)
    .maybeSingle();

  if (transferError) handleDatabaseError(transferError);

  if (!transfer) {
    throw new StockTransferError(
      "Stock transfer not found.",
      404,
      "TRANSFER_NOT_FOUND",
    );
  }

  if (transfer.destination_location_id !== activeLocationId) {
    throw new StockTransferError(
      "You can only receive transfers at their destination inventory location. Switch to the destination location first.",
      403,
      "WRONG_RECEIVING_LOCATION",
    );
  }

  if (transfer.status !== "IN_TRANSIT") {
    throw new StockTransferError(
      "Only in-transit transfers can be received.",
      400,
      "TRANSFER_NOT_IN_TRANSIT",
    );
  }

  // The RPC remains the final authority for completing the transfer.
  const { data, error } = await admin.rpc(
    "complete_inventory_transfer",
    {
      p_shop_id: context.shopId,
      p_transfer_id: transferId,
      p_received_by: context.userId,
    },
  );

  if (error) handleDatabaseError(error);

  return data;
}

/**
 * Cancel a draft transfer.
 */
export async function cancelStockTransfer(
  transferId: string,
) {
  const context = await requireShopPermission(
    "inventory.transfers.manage",
  );

  if (!isValidUuid(transferId)) {
    throw new StockTransferError("Invalid transfer ID.");
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "cancel_inventory_transfer",
    {
      p_shop_id: context.shopId,
      p_transfer_id: transferId,
    },
  );

  if (error) handleDatabaseError(error);

  return data;
}
