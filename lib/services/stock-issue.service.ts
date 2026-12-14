
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireShopPermission } from "./require-shop-permission.service";

type StockIssueInput = {
  variantId: string;
  unitId: string;
  quantity: string | number;
  idempotencyKey: string;
  referenceType?: string | null;
  referenceId?: string | null;
  notes?: string | null;
};

type DatabaseError = {
  message?: string;
  code?: string;
};

export class StockIssueError extends Error {
  status: number;
  code: string;

  constructor(
    message: string,
    status = 400,
    code = "STOCK_ISSUE_ERROR",
  ) {
    super(message);
    this.name = "StockIssueError";
    this.status = status;
    this.code = code;
  }
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// NUMERIC(18,4): maximum 14 integer digits and 4 decimal places.
const QUANTITY_REGEX = /^\d{1,14}(\.\d{1,4})?$/;

function handleDatabaseError(error: DatabaseError): never {
  if (error.code === "23505") {
    throw new StockIssueError(
      "This stock issue has already been processed.",
      409,
      "DUPLICATE_STOCK_ISSUE",
    );
  }

  if (error.code === "23503" || error.code === "22P02") {
    throw new StockIssueError(
      "Invalid inventory reference or input.",
      400,
      "INVALID_INVENTORY_REFERENCE",
    );
  }

  console.error("Stock issue database error:", error);

  throw new StockIssueError(
    "Unable to complete the stock issue. Please try again.",
    500,
    "STOCK_ISSUE_DATABASE_ERROR",
  );
}

function isValidUuid(value: string) {
  return UUID_REGEX.test(value);
}

function validateQuantity(value: string | number): string {
  const quantity = String(value).trim();

  if (!QUANTITY_REGEX.test(quantity)) {
    throw new StockIssueError(
      "Quantity must have up to 14 integer digits and 4 decimal places.",
      400,
      "INVALID_QUANTITY",
    );
  }

  if (!/[1-9]/.test(quantity)) {
    throw new StockIssueError(
      "Quantity must be greater than zero.",
      400,
      "INVALID_QUANTITY",
    );
  }

  return quantity;
}

function validateConversionFactor(value: string): string {
  const factor = value.trim();

  if (!QUANTITY_REGEX.test(factor) || !/[1-9]/.test(factor)) {
    throw new StockIssueError(
      "Invalid unit conversion factor.",
      400,
      "INVALID_CONVERSION_FACTOR",
    );
  }

  return factor;
}

function multiplyDecimals(first: string, second: string): string {
  const toParts = (value: string) => {
    const [integer = "0", fraction = ""] = value.split(".");

    return {
      digits: BigInt(`${integer}${fraction}`),
      scale: fraction.length,
    };
  };

  const a = toParts(first);
  const b = toParts(second);

  const result = a.digits * b.digits;
  const scale = a.scale + b.scale;

  if (scale === 0) return result.toString();

  const padded = result.toString().padStart(scale + 1, "0");
  const integer = padded.slice(0, -scale);
  const fraction = padded.slice(-scale).replace(/0+$/, "");

  return fraction ? `${integer}.${fraction}` : integer;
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
    throw new StockIssueError(
      "No active inventory location is available.",
      400,
      "INVENTORY_LOCATION_UNAVAILABLE",
    );
  }

  return fallbackLocation;
}

export async function createStockIssue(input: StockIssueInput) {
  const context = await requireShopPermission("inventory.issue");
  const admin = createAdminClient();

  if (!isValidUuid(input.variantId) || !isValidUuid(input.unitId)) {
    throw new StockIssueError(
      "Invalid product variant or unit.",
      400,
      "INVALID_REFERENCE",
    );
  }

  if (
    typeof input.idempotencyKey !== "string" ||
    !input.idempotencyKey.trim() ||
    input.idempotencyKey.trim().length > 200
  ) {
    throw new StockIssueError(
      "Invalid idempotency key.",
      400,
      "INVALID_IDEMPOTENCY_KEY",
    );
  }

  if (
    input.referenceId &&
    !isValidUuid(input.referenceId)
  ) {
    throw new StockIssueError(
      "Invalid reference ID.",
      400,
      "INVALID_REFERENCE_ID",
    );
  }

  if (
    input.referenceType &&
    input.referenceType.length > 100
  ) {
    throw new StockIssueError(
      "Reference type cannot exceed 100 characters.",
      400,
      "INVALID_REFERENCE_TYPE",
    );
  }

  if (input.notes && input.notes.length > 1000) {
    throw new StockIssueError(
      "Notes cannot exceed 1000 characters.",
      400,
      "INVALID_NOTES",
    );
  }

  const enteredQuantity = validateQuantity(input.quantity);

  const location = await getActiveInventoryLocation(
    admin,
    context.shopId,
    context.membership.id,
    context.userId,
  );

  const { data: variant, error: variantError } = await admin
    .from("catalogue_variants")
    .select("id, item_id, variant_name, sku, unit_id")
    .eq("id", input.variantId)
    .eq("shop_id", context.shopId)
    .eq("status", "ACTIVE")
    .maybeSingle();

  if (variantError) handleDatabaseError(variantError);

  if (!variant) {
    throw new StockIssueError(
      "Selected product variant is unavailable.",
      404,
      "VARIANT_NOT_FOUND",
    );
  }

  const { data: item, error: itemError } = await admin
    .from("catalogue_items")
    .select("id, name, status, track_inventory, item_type")
    .eq("id", variant.item_id)
    .eq("shop_id", context.shopId)
    .eq("status", "ACTIVE")
    .eq("track_inventory", true)
    .neq("item_type", "SERVICE")
    .maybeSingle();

  if (itemError) handleDatabaseError(itemError);

  if (!item) {
    throw new StockIssueError(
      "This product is not available for inventory operations.",
      400,
      "ITEM_NOT_INVENTORY_TRACKED",
    );
  }

  const { data: variantUnit, error: variantUnitError } = await admin
    .from("catalogue_variant_units")
    .select("unit_id, conversion_factor, is_base, is_sellable")
    .eq("shop_id", context.shopId)
    .eq("variant_id", variant.id)
    .eq("unit_id", input.unitId)
    .eq("is_sellable", true)
    .maybeSingle();

  if (variantUnitError) handleDatabaseError(variantUnitError);

  if (!variantUnit) {
    throw new StockIssueError(
      "Selected unit is not configured as a sellable unit for this product.",
      400,
      "INVALID_ISSUE_UNIT",
    );
  }

  const conversionFactor = validateConversionFactor(
    String(variantUnit.conversion_factor),
  );

  const { data: measurementUnit, error: unitError } = await admin
    .from("measurement_units")
    .select("id, name, symbol")
    .eq("id", input.unitId)
    .eq("is_active", true)
    .or(`shop_id.is.null,shop_id.eq.${context.shopId}`)
    .maybeSingle();

  if (unitError) handleDatabaseError(unitError);

  if (!measurementUnit) {
    throw new StockIssueError(
      "Selected measurement unit is unavailable.",
      400,
      "MEASUREMENT_UNIT_UNAVAILABLE",
    );
  }

  const baseQuantity = multiplyDecimals(
    enteredQuantity,
    conversionFactor,
  );

  if (
    !QUANTITY_REGEX.test(baseQuantity) ||
    !/[1-9]/.test(baseQuantity)
  ) {
    throw new StockIssueError(
      "Converted quantity exceeds the supported precision of 4 decimal places.",
      400,
      "INVALID_CONVERTED_QUANTITY",
    );
  }

  const { data: movement, error: movementError } = await admin.rpc(
    "issue_inventory_stock",
    {
      p_shop_id: context.shopId,
      p_location_id: location.id,
      p_variant_id: variant.id,
      p_quantity: baseQuantity,
      p_idempotency_key: input.idempotencyKey.trim(),
      p_created_by: context.userId,
      p_reference_type: input.referenceType?.trim() || null,
      p_reference_id: input.referenceId || null,
      p_notes: input.notes?.trim() || null,
    },
  );

  if (movementError) handleDatabaseError(movementError);

  return {
    movement,
    product: {
      itemId: item.id,
      itemName: item.name,
      variantId: variant.id,
      variantName: variant.variant_name,
      sku: variant.sku,
    },
    location,
    enteredQuantity,
    enteredUnit: measurementUnit,
    baseQuantity,
    baseUnitId: variant.unit_id,
    conversionFactor,
  };
}

export async function getStockIssueOptions() {
  const context = await requireShopPermission("inventory.issue");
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

  const { data: variantUnits, error: variantUnitsError } = await admin
    .from("catalogue_variant_units")
    .select("variant_id, unit_id, conversion_factor, is_base, is_sellable")
    .eq("shop_id", context.shopId)
    .in("variant_id", variantIds)
    .eq("is_sellable", true);

  if (variantUnitsError) handleDatabaseError(variantUnitsError);

  const unitIds = [
    ...new Set((variantUnits ?? []).map((unit) => unit.unit_id)),
  ];

  const { data: measurementUnits, error: measurementUnitsError } =
    unitIds.length > 0
      ? await admin
          .from("measurement_units")
          .select("id, name, symbol, is_active, shop_id")
          .in("id", unitIds)
          .eq("is_active", true)
          .or(`shop_id.is.null,shop_id.eq.${context.shopId}`)
      : { data: [], error: null };

  if (measurementUnitsError) {
    handleDatabaseError(measurementUnitsError);
  }

  const measurementUnitMap = new Map(
    (measurementUnits ?? []).map((unit) => [unit.id, unit]),
  );

  const itemMap = new Map(
    (items ?? []).map((item) => [item.id, item]),
  );

  const variantUnitMap = new Map<
    string,
    {
      id: string;
      name: string;
      symbol: string;
      conversionFactor: string;
      isBase: boolean;
    }[]
  >();

  for (const variantUnit of variantUnits ?? []) {
    const unit = measurementUnitMap.get(variantUnit.unit_id);

    if (!unit) continue;

    const current = variantUnitMap.get(variantUnit.variant_id) ?? [];

    current.push({
      id: unit.id,
      name: unit.name,
      symbol: unit.symbol,
      conversionFactor: String(variantUnit.conversion_factor),
      isBase: variantUnit.is_base,
    });

    variantUnitMap.set(variantUnit.variant_id, current);
  }

  return {
    location,
    variants: (variants ?? []).map((variant) => {
      const item = itemMap.get(variant.item_id);
      const units = variantUnitMap.get(variant.id) ?? [];

      return {
        id: variant.id,
        itemId: variant.item_id,
        itemName: item?.name ?? "Unknown product",
        variantName: variant.variant_name,
        sku: variant.sku,
        baseUnitId: variant.unit_id,
        units,
        canIssue: units.length > 0,
        issueUnavailableReason:
          units.length === 0
            ? "No active sellable units are configured for this variant."
            : null,
      };
    }),
  };
}
