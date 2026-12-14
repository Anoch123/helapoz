
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireShopPermission } from "./require-shop-permission.service";

export class InventoryReportError extends Error {
  status: number;
  code: string;

  constructor(
    message: string,
    status = 400,
    code = "INVENTORY_REPORT_ERROR",
  ) {
    super(message);
    this.name = "InventoryReportError";
    this.status = status;
    this.code = code;
  }
}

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

const ALLOWED_MOVEMENT_TYPES = [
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
] as const;

function normalizePagination(filters: ReportFilters) {
  const limit = Math.min(
    Math.max(Number(filters.limit) || 20, 1),
    100,
  );

  const offset = Math.max(Number(filters.offset) || 0, 0);

  return { limit, offset };
}

function escapeSearch(value: string) {
  return value.replace(/[,%()]/g, "");
}

function validateUuid(value: string, field: string) {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  if (!uuidRegex.test(value)) {
    throw new InventoryReportError(
      `Invalid ${field}.`,
      400,
      "INVALID_REPORT_FILTER",
    );
  }
}

function validateDate(value: string, field: string) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(Date.parse(`${value}T00:00:00.000Z`))
  ) {
    throw new InventoryReportError(
      `Invalid ${field}. Use YYYY-MM-DD format.`,
      400,
      "INVALID_REPORT_DATE",
    );
  }
}

function handleDatabaseError(error: {
  message?: string;
  code?: string;
}) {
  throw new InventoryReportError(
    error.message || "Unable to retrieve inventory report.",
    500,
    error.code || "DATABASE_ERROR",
  );
}

/**
 * Find matching variant IDs using product and variant information.
 * All queries remain scoped to the current shop.
 */
async function findMatchingVariantIds(
  supabase: ReturnType<typeof createAdminClient>,
  shopId: string,
  search: string,
) {
  const term = escapeSearch(search.trim());

  if (!term) return null;

  const pattern = `%${term}%`;

  const [
    variantNameResult,
    variantSkuResult,
    itemNameResult,
  ] = await Promise.all([
    supabase
      .from("catalogue_variants")
      .select("id")
      .eq("shop_id", shopId)
      .or(`variant_name.ilike.${pattern},sku.ilike.${pattern},barcode.ilike.${pattern}`),

    supabase
      .from("catalogue_variants")
      .select("id")
      .eq("shop_id", shopId)
      .ilike("sku", pattern),

    supabase
      .from("catalogue_items")
      .select("id")
      .eq("shop_id", shopId)
      .ilike("name", pattern),
  ]);

  if (
    variantNameResult.error ||
    variantSkuResult.error ||
    itemNameResult.error
  ) {
    handleDatabaseError(
      variantNameResult.error ||
      variantSkuResult.error ||
      itemNameResult.error!,
    );
  }

  const variantIds = new Set<string>();

  for (const variant of variantNameResult.data || []) {
    variantIds.add(variant.id);
  }

  for (const variant of variantSkuResult.data || []) {
    variantIds.add(variant.id);
  }

  const itemIds = (itemNameResult.data || []).map(
    (item) => item.id,
  );

  if (itemIds.length > 0) {
    const { data, error } = await supabase
      .from("catalogue_variants")
      .select("id")
      .eq("shop_id", shopId)
      .in("item_id", itemIds);

    if (error) handleDatabaseError(error);

    for (const variant of data || []) {
      variantIds.add(variant.id);
    }
  }

  return Array.from(variantIds);
}

/**
 * Retrieve related product, variant, unit, and location records.
 * Separate shop-scoped queries avoid relying on guessed FK relation names.
 */
async function enrichInventoryRows(
  supabase: ReturnType<typeof createAdminClient>,
  shopId: string,
  rows: Array<{
    location_id: string;
    variant_id: string;
  }>,
) {
  const locationIds = [...new Set(rows.map((row) => row.location_id))];
  const variantIds = [...new Set(rows.map((row) => row.variant_id))];

  if (locationIds.length === 0 || variantIds.length === 0) {
    return {
      locations: new Map(),
      variants: new Map(),
      items: new Map(),
      units: new Map(),
    };
  }

  const [
    locationResult,
    variantResult,
  ] = await Promise.all([
    supabase
      .from("inventory_locations")
      .select("id, location_code, name, location_type, status")
      .eq("shop_id", shopId)
      .in("id", locationIds),

    supabase
      .from("catalogue_variants")
      .select("id, item_id, unit_id, variant_name, sku, barcode, status")
      .eq("shop_id", shopId)
      .in("id", variantIds),
  ]);

  if (locationResult.error) handleDatabaseError(locationResult.error);
  if (variantResult.error) handleDatabaseError(variantResult.error);

  const variants = variantResult.data || [];
  const itemIds = [...new Set(variants.map((variant) => variant.item_id))];
  const unitIds = [...new Set(variants.map((variant) => variant.unit_id))];

  const [itemResult, unitResult] = await Promise.all([
    itemIds.length
      ? supabase
          .from("catalogue_items")
          .select("id, name, item_type, status, track_inventory")
          .eq("shop_id", shopId)
          .in("id", itemIds)
      : Promise.resolve({ data: [], error: null }),

    unitIds.length
      ? supabase
          .from("measurement_units")
          .select("id, name, symbol, code")
          .or(`shop_id.eq.${shopId},shop_id.is.null`)
          .in("id", unitIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (itemResult.error) handleDatabaseError(itemResult.error);
  if (unitResult.error) handleDatabaseError(unitResult.error);

  return {
    locations: new Map(
      (locationResult.data || []).map((location) => [
        location.id,
        location,
      ]),
    ),
    variants: new Map(
      variants.map((variant) => [variant.id, variant]),
    ),
    items: new Map(
      (itemResult.data || []).map((item) => [item.id, item]),
    ),
    units: new Map(
      (unitResult.data || []).map((unit) => [unit.id, unit]),
    ),
  };
}

/**
 * STOCK BALANCE REPORT
 */
export async function getStockBalanceReport(
  filters: ReportFilters = {},
) {
  const context = await requireShopPermission(
    "inventory.reports.view",
  );

  const supabase = createAdminClient();
  const { limit, offset } = normalizePagination(filters);

  if (filters.locationId) {
    validateUuid(filters.locationId, "location ID");
  }

  let matchingVariantIds: string[] | null = null;

  if (filters.search?.trim()) {
    matchingVariantIds = await findMatchingVariantIds(
      supabase,
      context.shopId,
      filters.search,
    );

    if (matchingVariantIds && matchingVariantIds.length === 0) {
      return {
        balances: [],
        total: 0,
        limit,
        offset,
      };
    }
  }

  let query = supabase
    .from("inventory_balances")
    .select(
      `
        id,
        location_id,
        variant_id,
        quantity_on_hand,
        quantity_reserved,
        quantity_available,
        updated_at
      `,
      { count: "exact" },
    )
    .eq("shop_id", context.shopId);

  if (filters.locationId) {
    query = query.eq("location_id", filters.locationId);
  }

  if (matchingVariantIds) {
    query = query.in("variant_id", matchingVariantIds);
  }

  const {
    data,
    error,
    count,
  } = await query
    .order("updated_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) handleDatabaseError(error);

  const rows = data || [];

  const related = await enrichInventoryRows(
    supabase,
    context.shopId,
    rows,
  );

  const balances = rows.map((row) => {
    const variant = related.variants.get(row.variant_id);
    const item = variant
      ? related.items.get(variant.item_id)
      : null;
    const unit = variant
      ? related.units.get(variant.unit_id)
      : null;
    const location = related.locations.get(row.location_id);

    return {
      id: row.id,
      location,
      product: item,
      variant,
      unit,
      quantityOnHand: row.quantity_on_hand,
      quantityReserved: row.quantity_reserved,
      quantityAvailable: row.quantity_available,
      updatedAt: row.updated_at,
    };
  });

  return {
    balances,
    total: count || 0,
    limit,
    offset,
  };
}

/**
 * STOCK MOVEMENT HISTORY REPORT
 */
export async function getStockMovementReport(
  filters: MovementFilters = {},
) {
  const context = await requireShopPermission(
    "inventory.reports.view",
  );

  const supabase = createAdminClient();
  const { limit, offset } = normalizePagination(filters);

  if (filters.locationId) {
    validateUuid(filters.locationId, "location ID");
  }

  if (filters.variantId) {
    validateUuid(filters.variantId, "variant ID");
  }

  if (filters.movementType) {
    if (
      !ALLOWED_MOVEMENT_TYPES.includes(
        filters.movementType as (typeof ALLOWED_MOVEMENT_TYPES)[number],
      )
    ) {
      throw new InventoryReportError(
        "Invalid movement type.",
        400,
        "INVALID_MOVEMENT_TYPE",
      );
    }
  }

  if (filters.fromDate) {
    validateDate(filters.fromDate, "start date");
  }

  if (filters.toDate) {
    validateDate(filters.toDate, "end date");
  }

  if (
    filters.fromDate &&
    filters.toDate &&
    filters.fromDate > filters.toDate
  ) {
    throw new InventoryReportError(
      "Start date cannot be after end date.",
      400,
      "INVALID_REPORT_DATE_RANGE",
    );
  }

  let matchingVariantIds: string[] | null = null;

  if (filters.search?.trim()) {
    matchingVariantIds = await findMatchingVariantIds(
      supabase,
      context.shopId,
      filters.search,
    );

    if (matchingVariantIds && matchingVariantIds.length === 0) {
      return {
        movements: [],
        total: 0,
        limit,
        offset,
      };
    }
  }

  let query = supabase
    .from("inventory_movements")
    .select(
      `
        id,
        location_id,
        variant_id,
        movement_type,
        quantity_delta,
        quantity_before,
        quantity_after,
        reference_type,
        reference_id,
        notes,
        created_by,
        created_at
      `,
      { count: "exact" },
    )
    .eq("shop_id", context.shopId);

  if (filters.locationId) {
    query = query.eq("location_id", filters.locationId);
  }

  if (filters.variantId) {
    query = query.eq("variant_id", filters.variantId);
  }

  if (filters.movementType) {
    query = query.eq("movement_type", filters.movementType);
  }

  if (matchingVariantIds) {
    query = query.in("variant_id", matchingVariantIds);
  }

  if (filters.fromDate) {
    query = query.gte(
      "created_at",
      `${filters.fromDate}T00:00:00.000Z`,
    );
  }

  if (filters.toDate) {
    query = query.lt(
      "created_at",
      new Date(
        new Date(`${filters.toDate}T00:00:00.000Z`).getTime() +
          24 * 60 * 60 * 1000,
      ).toISOString(),
    );
  }

  const {
    data,
    error,
    count,
  } = await query
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) handleDatabaseError(error);

  const rows = data || [];

  const related = await enrichInventoryRows(
    supabase,
    context.shopId,
    rows,
  );

  const movements = rows.map((row) => {
    const variant = related.variants.get(row.variant_id);
    const item = variant
      ? related.items.get(variant.item_id)
      : null;
    const unit = variant
      ? related.units.get(variant.unit_id)
      : null;
    const location = related.locations.get(row.location_id);

    return {
      id: row.id,
      location,
      product: item,
      variant,
      unit,
      movementType: row.movement_type,
      quantityDelta: row.quantity_delta,
      quantityBefore: row.quantity_before,
      quantityAfter: row.quantity_after,
      referenceType: row.reference_type,
      referenceId: row.reference_id,
      notes: row.notes,
      createdBy: row.created_by,
      createdAt: row.created_at,
    };
  });

  return {
    movements,
    total: count || 0,
    limit,
    offset,
  };
}

/**
 * REPORT FILTER OPTIONS
 */
export async function getInventoryReportOptions() {
  const context = await requireShopPermission(
    "inventory.reports.view",
  );

  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("inventory_locations")
    .select(
      "id, location_code, name, location_type, status, is_default",
    )
    .eq("shop_id", context.shopId)
    .order("is_default", { ascending: false })
    .order("name", { ascending: true });

  if (error) handleDatabaseError(error);

  return {
    locations: data || [],
    movementTypes: ALLOWED_MOVEMENT_TYPES,
  };
}
