
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireShopPermission } from "./require-shop-permission.service";

export class InventoryReportError extends Error {
  constructor(
    message: string,
    public readonly status = 500,
    public readonly code = "INVENTORY_REPORT_ERROR",
  ) {
    super(message);
    this.name = "InventoryReportError";
  }
}

export type InventoryMovementType =
  | "OPENING"
  | "RECEIPT"
  | "ISSUE"
  | "SALE"
  | "RETURN_IN"
  | "RETURN_OUT"
  | "ADJUSTMENT_IN"
  | "ADJUSTMENT_OUT"
  | "TRANSFER_IN"
  | "TRANSFER_OUT";

const ALLOWED_MOVEMENT_TYPES: InventoryMovementType[] = [
  "OPENING",
  "RECEIPT",
  "ISSUE",
  "SALE",
  "RETURN_IN",
  "RETURN_OUT",
  "ADJUSTMENT_IN",
  "ADJUSTMENT_OUT",
  "TRANSFER_IN",
  "TRANSFER_OUT",
];

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const MAX_SEARCH_LENGTH = 100;

type ReportFilters = {
  locationId?: string;
  search?: string;
  limit?: number;
  offset?: number;
};

type MovementFilters = ReportFilters & {
  movementType?: string;
  variantId?: string;
  fromDate?: string;
  toDate?: string;
};

function normalizePagination(
  limit?: number,
  offset?: number,
) {
  const safeLimit =
    limit !== undefined && Number.isFinite(limit)
      ? Math.min(Math.max(Math.floor(limit), 1), MAX_LIMIT)
      : DEFAULT_LIMIT;

  const safeOffset =
    offset !== undefined && Number.isFinite(offset)
      ? Math.max(Math.floor(offset), 0)
      : 0;

  return {
    limit: safeLimit,
    offset: safeOffset,
  };
}

function validateUuid(value: string, field: string) {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidRegex.test(value)) {
    throw new InventoryReportError(
      `Invalid ${field}.`,
      400,
      "INVALID_FILTER",
    );
  }
}

function validateDate(value: string, field: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new InventoryReportError(
      `Invalid ${field}. Use YYYY-MM-DD.`,
      400,
      "INVALID_DATE",
    );
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new InventoryReportError(
      `Invalid ${field}.`,
      400,
      "INVALID_DATE",
    );
  }
}

function normalizeSearch(value?: string): string | null {
  if (!value) return null;

  const trimmed = value.trim();

  if (!trimmed) return null;

  if (trimmed.length > MAX_SEARCH_LENGTH) {
    throw new InventoryReportError(
      `Search cannot exceed ${MAX_SEARCH_LENGTH} characters.`,
      400,
      "SEARCH_TOO_LONG",
    );
  }

  // Prevent user-provided LIKE wildcards and escape characters
  // from changing the intended search pattern.
  const normalized = trimmed.replace(/[%_\\]/g, "").trim();

  return normalized || null;
}

function handleDatabaseError(
  error: { message?: string; code?: string } | null,
  operation: string,
): never {
  console.error(`Inventory report ${operation} failed:`, {
    message: error?.message,
    code: error?.code,
  });

  throw new InventoryReportError(
    "Unable to retrieve the inventory report. Please try again.",
    500,
    "INVENTORY_REPORT_QUERY_FAILED",
  );
}

async function validateLocation(
  admin: ReturnType<typeof createAdminClient>,
  shopId: string,
  locationId?: string,
) {
  if (!locationId) return;

  validateUuid(locationId, "location ID");

  const { data, error } = await admin
    .from("inventory_locations")
    .select("id")
    .eq("shop_id", shopId)
    .eq("id", locationId)
    .maybeSingle();

  if (error) {
    handleDatabaseError(error, "location validation");
  }

  if (!data) {
    throw new InventoryReportError(
      "The selected inventory location was not found.",
      404,
      "LOCATION_NOT_FOUND",
    );
  }
}

async function findMatchingVariantIds(
  admin: ReturnType<typeof createAdminClient>,
  shopId: string,
  search?: string,
): Promise<string[] | null> {
  const term = normalizeSearch(search);

  if (term === null) {
    // No search filter was supplied.
    return search?.trim() ? [] : null;
  }

  const pattern = `%${term}%`;

  // Use separate filters instead of constructing a raw PostgREST
  // .or() expression from user-provided search text.
  const [
    variantNameResult,
    skuResult,
    barcodeResult,
    itemResult,
  ] = await Promise.all([
    admin
      .from("catalogue_variants")
      .select("id")
      .eq("shop_id", shopId)
      .ilike("variant_name", pattern),

    admin
      .from("catalogue_variants")
      .select("id")
      .eq("shop_id", shopId)
      .ilike("sku", pattern),

    admin
      .from("catalogue_variants")
      .select("id")
      .eq("shop_id", shopId)
      .ilike("barcode", pattern),

    admin
      .from("catalogue_items")
      .select("id")
      .eq("shop_id", shopId)
      .ilike("name", pattern),
  ]);

  if (variantNameResult.error) {
    handleDatabaseError(
      variantNameResult.error,
      "variant name search",
    );
  }

  if (skuResult.error) {
    handleDatabaseError(skuResult.error, "SKU search");
  }

  if (barcodeResult.error) {
    handleDatabaseError(
      barcodeResult.error,
      "barcode search",
    );
  }

  if (itemResult.error) {
    handleDatabaseError(
      itemResult.error,
      "product search",
    );
  }

  const itemIds = (itemResult.data ?? []).map(
    (item) => item.id,
  );

  let itemVariants: { id: string }[] = [];

  if (itemIds.length > 0) {
    const { data, error } = await admin
      .from("catalogue_variants")
      .select("id")
      .eq("shop_id", shopId)
      .in("item_id", itemIds);

    if (error) {
      handleDatabaseError(
        error,
        "product variant search",
      );
    }

    itemVariants = data ?? [];
  }

  return [
    ...new Set([
      ...(variantNameResult.data ?? []).map(
        (variant) => variant.id,
      ),
      ...(skuResult.data ?? []).map(
        (variant) => variant.id,
      ),
      ...(barcodeResult.data ?? []).map(
        (variant) => variant.id,
      ),
      ...itemVariants.map((variant) => variant.id),
    ]),
  ];
}

async function enrichInventoryRows<
  T extends {
    location_id: string;
    variant_id: string;
  },
>(
  admin: ReturnType<typeof createAdminClient>,
  shopId: string,
  rows: T[],
) {
  const locationIds = [
    ...new Set(rows.map((row) => row.location_id)),
  ];

  const variantIds = [
    ...new Set(rows.map((row) => row.variant_id)),
  ];

  const { data: locations, error: locationError } =
    locationIds.length > 0
      ? await admin
          .from("inventory_locations")
          .select(
            "id, location_code, name, location_type, status, is_default",
          )
          .eq("shop_id", shopId)
          .in("id", locationIds)
      : { data: [], error: null };

  if (locationError) {
    handleDatabaseError(
      locationError,
      "location details",
    );
  }

  const { data: variants, error: variantError } =
    variantIds.length > 0
      ? await admin
          .from("catalogue_variants")
          .select(
            "id, item_id, unit_id, variant_name, sku, barcode, status",
          )
          .eq("shop_id", shopId)
          .in("id", variantIds)
      : { data: [], error: null };

  if (variantError) {
    handleDatabaseError(
      variantError,
      "variant details",
    );
  }

  const itemIds = [
    ...new Set(
      (variants ?? []).map((variant) => variant.item_id),
    ),
  ];

  const unitIds = [
    ...new Set(
      (variants ?? [])
        .map((variant) => variant.unit_id)
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  const { data: products, error: productError } =
    itemIds.length > 0
      ? await admin
          .from("catalogue_items")
          .select(
            "id, name, item_type, status, track_inventory",
          )
          .eq("shop_id", shopId)
          .in("id", itemIds)
      : { data: [], error: null };

  if (productError) {
    handleDatabaseError(
      productError,
      "product details",
    );
  }

  const { data: units, error: unitError } =
    unitIds.length > 0
      ? await admin
          .from("measurement_units")
          .select("id, name, symbol, code")
          .in("id", unitIds)
          .or(`shop_id.eq.${shopId},shop_id.is.null`)
      : { data: [], error: null };

  if (unitError) {
    handleDatabaseError(
      unitError,
      "measurement unit details",
    );
  }

  const locationMap = new Map(
    (locations ?? []).map((item) => [
      item.id,
      item,
    ]),
  );

  const variantMap = new Map(
    (variants ?? []).map((item) => [
      item.id,
      item,
    ]),
  );

  const productMap = new Map(
    (products ?? []).map((item) => [
      item.id,
      item,
    ]),
  );

  const unitMap = new Map(
    (units ?? []).map((item) => [
      item.id,
      item,
    ]),
  );

  return rows.map((row) => {
    const variant =
      variantMap.get(row.variant_id) ?? null;

    return {
      ...row,
      location:
        locationMap.get(row.location_id) ?? null,
      variant,
      product: variant
        ? productMap.get(variant.item_id) ?? null
        : null,
      unit: variant?.unit_id
        ? unitMap.get(variant.unit_id) ?? null
        : null,
    };
  });
}

export async function getInventoryReportOptions() {
  const context = await requireShopPermission(
    "inventory.reports.view",
  );

  const admin = createAdminClient();

  const { data: locations, error } = await admin
    .from("inventory_locations")
    .select(
      "id, location_code, name, location_type, status, is_default",
    )
    .eq("shop_id", context.shopId)
    .order("is_default", { ascending: false })
    .order("name", { ascending: true });

  if (error) {
    handleDatabaseError(error, "report options");
  }

  return {
    locations: locations ?? [],
    movementTypes: ALLOWED_MOVEMENT_TYPES,
  };
}

export async function getStockBalanceReport(
  filters: ReportFilters = {},
) {
  const context = await requireShopPermission(
    "inventory.reports.view",
  );

  const admin = createAdminClient();

  const { limit, offset } = normalizePagination(
    filters.limit,
    filters.offset,
  );

  await validateLocation(
    admin,
    context.shopId,
    filters.locationId,
  );

  const matchingVariantIds =
    await findMatchingVariantIds(
      admin,
      context.shopId,
      filters.search,
    );

  if (
    matchingVariantIds !== null &&
    matchingVariantIds.length === 0
  ) {
    return {
      balances: [],
      total: 0,
      limit,
      offset,
    };
  }

  let query = admin
    .from("inventory_balances")
    .select(
      "id, location_id, variant_id, quantity_on_hand, quantity_reserved, quantity_available, updated_at",
      { count: "exact" },
    )
    .eq("shop_id", context.shopId)
    .order("updated_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + limit - 1);

  if (filters.locationId) {
    query = query.eq(
      "location_id",
      filters.locationId,
    );
  }

  if (matchingVariantIds !== null) {
    query = query.in(
      "variant_id",
      matchingVariantIds,
    );
  }

  const { data, error, count } = await query;

  if (error) {
    handleDatabaseError(
      error,
      "stock balances",
    );
  }

  const enriched = await enrichInventoryRows(
    admin,
    context.shopId,
    data ?? [],
  );

  return {
    balances: enriched.map((row) => ({
      id: row.id,
      location: row.location,
      product: row.product,
      variant: row.variant,
      unit: row.unit,
      quantityOnHand: Number(row.quantity_on_hand),
      quantityReserved: Number(row.quantity_reserved),
      quantityAvailable: Number(row.quantity_available),
      updatedAt: row.updated_at,
    })),
    total: count ?? 0,
    limit,
    offset,
  };
}

export async function getStockMovementReport(
  filters: MovementFilters = {},
) {
  const context = await requireShopPermission(
    "inventory.reports.view",
  );

  const admin = createAdminClient();

  const { limit, offset } = normalizePagination(
    filters.limit,
    filters.offset,
  );

  await validateLocation(
    admin,
    context.shopId,
    filters.locationId,
  );

  if (filters.variantId) {
    validateUuid(
      filters.variantId,
      "variant ID",
    );
  }

  if (
    filters.movementType &&
    !ALLOWED_MOVEMENT_TYPES.includes(
      filters.movementType as InventoryMovementType,
    )
  ) {
    throw new InventoryReportError(
      "Invalid movement type.",
      400,
      "INVALID_MOVEMENT_TYPE",
    );
  }

  if (filters.fromDate) {
    validateDate(
      filters.fromDate,
      "from date",
    );
  }

  if (filters.toDate) {
    validateDate(
      filters.toDate,
      "to date",
    );
  }

  if (
    filters.fromDate &&
    filters.toDate &&
    filters.fromDate > filters.toDate
  ) {
    throw new InventoryReportError(
      "From date cannot be later than to date.",
      400,
      "INVALID_DATE_RANGE",
    );
  }

  const matchingVariantIds =
    await findMatchingVariantIds(
      admin,
      context.shopId,
      filters.search,
    );

  if (
    matchingVariantIds !== null &&
    matchingVariantIds.length === 0
  ) {
    return {
      movements: [],
      total: 0,
      limit,
      offset,
    };
  }

  let query = admin
    .from("inventory_movements")
    .select(
      "id, location_id, variant_id, movement_type, quantity_delta, quantity_before, quantity_after, reference_type, reference_id, notes, created_by, created_at",
      { count: "exact" },
    )
    .eq("shop_id", context.shopId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + limit - 1);

  if (filters.locationId) {
    query = query.eq(
      "location_id",
      filters.locationId,
    );
  }

  if (filters.movementType) {
    query = query.eq(
      "movement_type",
      filters.movementType,
    );
  }

  if (filters.variantId) {
    query = query.eq(
      "variant_id",
      filters.variantId,
    );
  }

  if (matchingVariantIds !== null) {
    query = query.in(
      "variant_id",
      matchingVariantIds,
    );
  }

  if (filters.fromDate) {
    query = query.gte(
      "created_at",
      `${filters.fromDate}T00:00:00.000Z`,
    );
  }

  if (filters.toDate) {
    const nextDay = new Date(
      `${filters.toDate}T00:00:00.000Z`,
    );

    nextDay.setUTCDate(
      nextDay.getUTCDate() + 1,
    );

    query = query.lt(
      "created_at",
      nextDay.toISOString(),
    );
  }

  const { data, error, count } = await query;

  if (error) {
    handleDatabaseError(
      error,
      "stock movements",
    );
  }

  const enriched = await enrichInventoryRows(
    admin,
    context.shopId,
    data ?? [],
  );

  return {
    movements: enriched.map((row) => ({
      id: row.id,
      location: row.location,
      product: row.product,
      variant: row.variant,
      unit: row.unit,
      movementType:
        row.movement_type as InventoryMovementType,
      quantityDelta: Number(row.quantity_delta),
      quantityBefore: Number(row.quantity_before),
      quantityAfter: Number(row.quantity_after),
      referenceType: row.reference_type,
      referenceId: row.reference_id,
      notes: row.notes,
      createdBy: row.created_by,
      createdAt: row.created_at,
    })),
    total: count ?? 0,
    limit,
    offset,
  };
}
