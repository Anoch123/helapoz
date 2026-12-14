import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireShopPermission } from "./require-shop-permission.service";

type AdjustmentItemInput = {
  variantId: string;
  quantityDelta: string | number;
  notes?: string | null;
};

type CreateAdjustmentInput = {
  reason: string;
  notes?: string | null;
};

type AdjustmentListFilters = {
  status?: "DRAFT" | "POSTED" | "CANCELLED";
  locationId?: string;
  search?: string;
  limit?: number;
  offset?: number;
};

export class StockAdjustmentError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 400, code = "STOCK_ADJUSTMENT_ERROR") {
    super(message);
    this.name = "StockAdjustmentError";
    this.status = status;
    this.code = code;
  }
}

function handleDatabaseError(error: { message?: string; code?: string }) {
  if (error.code === "23505") {
    throw new StockAdjustmentError(
      "This adjustment item already exists.",
      409,
      "DUPLICATE_ADJUSTMENT_ITEM",
    );
  }

  if (error.code === "23503") {
    throw new StockAdjustmentError(
      "The selected inventory record is no longer available.",
      400,
      "INVALID_INVENTORY_REFERENCE",
    );
  }

  console.error("Stock adjustment database error:", error);

  throw new StockAdjustmentError(
    "Unable to complete the stock adjustment. Please try again.",
    500,
    "DATABASE_ERROR",
  );
}

function isValidUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function validateQuantityDelta(value: string | number): string {
  const quantity = String(value).trim();

  if (!/^-?(?:\d+\.?\d*|\.\d+)$/.test(quantity)) {
    throw new StockAdjustmentError("Enter a valid adjustment quantity.");
  }

  const unsigned = quantity.replace(/^-/, "");
  const [integer = "0", fraction = ""] = unsigned.split(".");

  if (!/[1-9]/.test(unsigned)) {
    throw new StockAdjustmentError("Adjustment quantity cannot be zero.");
  }

  if (fraction.length > 4) {
    throw new StockAdjustmentError(
      "Adjustment quantity cannot have more than 4 decimal places.",
    );
  }

  if (integer.replace(/^0+/, "").length > 14) {
    throw new StockAdjustmentError("Adjustment quantity is too large.");
  }

  return quantity;
}

function validateNotes(notes?: string | null) {
  if (notes && notes.length > 1000) {
    throw new StockAdjustmentError("Notes cannot exceed 1000 characters.");
  }

  return notes?.trim() || null;
}

async function getActiveInventoryLocation(
  admin: ReturnType<typeof createAdminClient>,
  shopId: string,
  membershipId: string,
  userId: string,
) {
  const { data: membership, error: membershipError } = await admin
    .from("shop_memberships")
    .select("active_inventory_location_id")
    .eq("id", membershipId)
    .eq("shop_id", shopId)
    .eq("user_id", userId)
    .eq("status", "ACTIVE")
    .maybeSingle();

  if (membershipError) handleDatabaseError(membershipError);

  if (membership?.active_inventory_location_id) {
    const { data: selectedLocation, error } = await admin
      .from("inventory_locations")
      .select("id, name, location_code")
      .eq("id", membership.active_inventory_location_id)
      .eq("shop_id", shopId)
      .eq("status", "ACTIVE")
      .maybeSingle();

    if (error) handleDatabaseError(error);

    if (selectedLocation) return selectedLocation;
  }

  const { data: fallbackLocation, error } = await admin
    .from("inventory_locations")
    .select("id, name, location_code")
    .eq("shop_id", shopId)
    .eq("status", "ACTIVE")
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) handleDatabaseError(error);

  if (!fallbackLocation) {
    throw new StockAdjustmentError(
      "No active inventory location is available.",
      400,
      "INVENTORY_LOCATION_UNAVAILABLE",
    );
  }

  return fallbackLocation;
}

/**
 * Get active inventory-tracked variants for adjustment entry.
 * Adjustment quantities are entered in each variant's base unit.
 */
export async function getStockAdjustmentOptions() {
  const context = await requireShopPermission("inventory.adjustments.manage");

  const admin = createAdminClient();

  const location = await getActiveInventoryLocation(
    admin,
    context.shopId,
    context.membership.id,
    context.userId,
  );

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
    return { location, variants: [] };
  }

  const { data: variants, error: variantsError } = await admin
    .from("catalogue_variants")
    .select("id, item_id, variant_name, sku, unit_id")
    .eq("shop_id", context.shopId)
    .eq("status", "ACTIVE")
    .in("item_id", itemIds)
    .order("variant_name");

  if (variantsError) handleDatabaseError(variantsError);

  const variantIds = (variants ?? []).map((variant) => variant.id);

  if (variantIds.length === 0) {
    return { location, variants: [] };
  }

  const unitIds = [
    ...new Set((variants ?? []).map((variant) => variant.unit_id)),
  ];

  const { data: units, error: unitsError } = await admin
    .from("measurement_units")
    .select("id, name, symbol")
    .in("id", unitIds)
    .eq("is_active", true)
    .or(`shop_id.is.null,shop_id.eq.${context.shopId}`);

  if (unitsError) handleDatabaseError(unitsError);

  const itemMap = new Map((items ?? []).map((item) => [item.id, item]));

  const unitMap = new Map((units ?? []).map((unit) => [unit.id, unit]));

  return {
    location,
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
        canAdjust: Boolean(unit),
        unavailableReason: unit
          ? null
          : "The base measurement unit is unavailable.",
      };
    }),
  };
}

/**
 * Create a draft adjustment for the active inventory location.
 */
export async function createStockAdjustment(input: CreateAdjustmentInput) {
  const context = await requireShopPermission("inventory.adjustments.manage");

  const admin = createAdminClient();

  const reason = input.reason?.trim();

  if (!reason || reason.length > 200) {
    throw new StockAdjustmentError(
      "Enter an adjustment reason (maximum 200 characters).",
    );
  }

  const notes = validateNotes(input.notes);

  const location = await getActiveInventoryLocation(
    admin,
    context.shopId,
    context.membership.id,
    context.userId,
  );

  const { data, error } = await admin.rpc("create_inventory_adjustment", {
    p_shop_id: context.shopId,
    p_location_id: location.id,
    p_reason: reason,
    p_created_by: context.userId,
    p_notes: notes,
  });

  if (error) handleDatabaseError(error);

  return { adjustment: data, location };
}

/**
 * List shop adjustments. Optional location, status and search filters.
 */
export async function getStockAdjustments(filters: AdjustmentListFilters = {}) {
  if (filters.search && filters.search.length > 100) {
    throw new StockAdjustmentError("Search cannot exceed 100 characters.");
  }

  const context = await requireShopPermission("inventory.adjustments.view");

  const admin = createAdminClient();

  if (filters.locationId && !isValidUuid(filters.locationId)) {
    throw new StockAdjustmentError("Invalid inventory location.");
  }

  const limit = Math.min(Math.max(filters.limit ?? 20, 1), 100);

  const offset = Math.max(filters.offset ?? 0, 0);

  let query = admin
    .from("inventory_adjustments")
    .select(
      `
        id,
        shop_id,
        location_id,
        adjustment_number,
        reason,
        notes,
        status,
        created_by,
        posted_by,
        posted_at,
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
    query = query.eq("location_id", filters.locationId);
  }

  if (filters.search?.trim()) {
    const search = filters.search.trim().replace(/[%_]/g, "");
    query = query.ilike("adjustment_number", `%${search}%`);
  }

  const { data, error, count } = await query;

  if (error) handleDatabaseError(error);

  return {
    adjustments: data ?? [],
    total: count ?? 0,
    limit,
    offset,
  };
}

/**
 * Get one adjustment and its items.
 */
export async function getStockAdjustment(adjustmentId: string) {
  const context = await requireShopPermission("inventory.adjustments.view");

  if (!isValidUuid(adjustmentId)) {
    throw new StockAdjustmentError("Invalid adjustment ID.");
  }

  const admin = createAdminClient();

  const { data: adjustment, error } = await admin
    .from("inventory_adjustments")
    .select("*")
    .eq("id", adjustmentId)
    .eq("shop_id", context.shopId)
    .maybeSingle();

  if (error) handleDatabaseError(error);

  if (!adjustment) {
    throw new StockAdjustmentError(
      "Inventory adjustment not found.",
      404,
      "ADJUSTMENT_NOT_FOUND",
    );
  }

  const { data: items, error: itemsError } = await admin
    .from("inventory_adjustment_items")
    .select("id, variant_id, quantity_delta, notes, created_at")
    .eq("shop_id", context.shopId)
    .eq("adjustment_id", adjustmentId)
    .order("created_at");

  if (itemsError) handleDatabaseError(itemsError);

  const variantIds = [...new Set((items ?? []).map((item) => item.variant_id))];

  if (variantIds.length === 0) {
    return { adjustment, items: [] };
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

  const variantMap = new Map(
    (variants ?? []).map((variant) => [variant.id, variant]),
  );

  const productMap = new Map(
    (products ?? []).map((product) => [product.id, product]),
  );

  return {
    adjustment,
    items: (items ?? []).map((item) => {
      const variant = variantMap.get(item.variant_id);
      const product = variant ? productMap.get(variant.item_id) : null;

      return {
        ...item,
        variant: variant
          ? {
              ...variant,
              itemName: product?.name ?? "Unknown product",
            }
          : null,
      };
    }),
  };
}

/**
 * Add an item to a draft adjustment.
 */
export async function addStockAdjustmentItem(
  adjustmentId: string,
  input: AdjustmentItemInput,
) {
  const context = await requireShopPermission("inventory.adjustments.manage");

  if (!isValidUuid(adjustmentId) || !isValidUuid(input.variantId)) {
    throw new StockAdjustmentError("Invalid adjustment or variant ID.");
  }

  const quantityDelta = validateQuantityDelta(input.quantityDelta);
  const notes = validateNotes(input.notes);

  const admin = createAdminClient();

  const { data, error } = await admin.rpc("add_inventory_adjustment_item", {
    p_shop_id: context.shopId,
    p_adjustment_id: adjustmentId,
    p_variant_id: input.variantId,
    p_quantity_delta: quantityDelta,
    p_notes: notes,
  });

  if (error) handleDatabaseError(error);

  return data;
}

/**
 * Update a draft adjustment item.
 */
export async function updateStockAdjustmentItem(
  adjustmentId: string,
  itemId: string,
  input: {
    quantityDelta: string | number;
    notes?: string | null;
  },
) {
  const context = await requireShopPermission("inventory.adjustments.manage");

  if (!isValidUuid(adjustmentId) || !isValidUuid(itemId)) {
    throw new StockAdjustmentError("Invalid adjustment or item ID.");
  }

  const quantityDelta = validateQuantityDelta(input.quantityDelta);
  const notes = validateNotes(input.notes);

  const admin = createAdminClient();

  const { data, error } = await admin.rpc("update_inventory_adjustment_item", {
    p_shop_id: context.shopId,
    p_adjustment_id: adjustmentId,
    p_item_id: itemId,
    p_quantity_delta: quantityDelta,
    p_notes: notes,
  });

  if (error) handleDatabaseError(error);

  return data;
}

/**
 * Remove an item from a draft adjustment.
 */
export async function removeStockAdjustmentItem(
  adjustmentId: string,
  itemId: string,
) {
  const context = await requireShopPermission("inventory.adjustments.manage");

  if (!isValidUuid(adjustmentId) || !isValidUuid(itemId)) {
    throw new StockAdjustmentError("Invalid adjustment or item ID.");
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc("remove_inventory_adjustment_item", {
    p_shop_id: context.shopId,
    p_adjustment_id: adjustmentId,
    p_item_id: itemId,
  });

  if (error) handleDatabaseError(error);

  return data;
}

/**
 * Post an adjustment and apply its stock movements.
 */
export async function postStockAdjustment(adjustmentId: string) {
  const context = await requireShopPermission("inventory.adjustments.post");

  if (!isValidUuid(adjustmentId)) {
    throw new StockAdjustmentError("Invalid adjustment ID.");
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc("post_inventory_adjustment", {
    p_shop_id: context.shopId,
    p_adjustment_id: adjustmentId,
    p_posted_by: context.userId,
  });

  if (error) handleDatabaseError(error);

  return data;
}

/**
 * Cancel a draft adjustment.
 */
export async function cancelStockAdjustment(adjustmentId: string) {
  const context = await requireShopPermission("inventory.adjustments.cancel");

  if (!isValidUuid(adjustmentId)) {
    throw new StockAdjustmentError("Invalid adjustment ID.");
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc("cancel_inventory_adjustment", {
    p_shop_id: context.shopId,
    p_adjustment_id: adjustmentId,
  });

  if (error) handleDatabaseError(error);

  return data;
}
