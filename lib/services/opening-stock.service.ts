import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireShopPermission } from "@/lib/services/require-shop-permission.service";

export class OpeningStockError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = "OpeningStockError";
  }
}

type CreateOpeningStockInput = {
  variantId: string;
  unitId: string;
  quantity: string | number;
  idempotencyKey: string;
  notes?: string | null;
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function handleDatabaseError(error: {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
}): never {
  console.error("Opening stock database error:", {
    code: error.code,
    message: error.message,
    details: error.details,
    hint: error.hint,
  });

  throw new OpeningStockError(
    "Unable to complete the opening stock operation.",
    500,
    "OPENING_STOCK_DATABASE_ERROR",
  );
}

function validateUuid(value: string, field: string): void {
  if (!UUID_REGEX.test(value)) {
    throw new OpeningStockError(`Invalid ${field}.`, 400, "VALIDATION_ERROR");
  }
}

/**
 * Multiplies two non-negative decimal strings without floating-point
 * arithmetic. This preserves the precision of PostgreSQL numeric values.
 */
function multiplyDecimals(first: string, second: string): string {
  const parseDecimal = (value: string) => {
    const [integerPart, fractionPart = ""] = value.split(".");

    return {
      digits: `${integerPart}${fractionPart}`.replace(/^0+(?=\d)/, ""),
      scale: fractionPart.length,
    };
  };

  const a = parseDecimal(first);
  const b = parseDecimal(second);

  const product = (
    BigInt(a.digits || "0") * BigInt(b.digits || "0")
  ).toString();

  const scale = a.scale + b.scale;

  if (scale === 0) return product;

  const padded = product.padStart(scale + 1, "0");
  const integerPart = padded.slice(0, -scale);
  const fractionPart = padded.slice(-scale).replace(/0+$/, "");

  return fractionPart ? `${integerPart}.${fractionPart}` : integerPart;
}

function validateQuantity(value: string | number): string {
  const quantity = String(value).trim();

  // NUMERIC(18,4): maximum 14 integer digits and 4 decimals.
  if (!/^\d{1,14}(\.\d{1,4})?$/.test(quantity)) {
    throw new OpeningStockError(
      "Quantity must have up to 14 integer digits and 4 decimal places.",
      400,
      "INVALID_QUANTITY",
    );
  }

  if (!/[1-9]/.test(quantity)) {
    throw new OpeningStockError(
      "Opening stock quantity must be greater than zero.",
      400,
      "INVALID_QUANTITY",
    );
  }

  return quantity;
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

  if (!membership) {
    throw new OpeningStockError(
      "Your active shop membership could not be verified.",
      403,
      "MEMBERSHIP_NOT_FOUND",
    );
  }

  const selectedLocationId = membership.active_inventory_location_id;

  if (selectedLocationId) {
    const { data, error } = await admin
      .from("inventory_locations")
      .select("id, name, location_code")
      .eq("id", selectedLocationId)
      .eq("shop_id", shopId)
      .eq("status", "ACTIVE")
      .maybeSingle();

    if (error) handleDatabaseError(error);

    if (data) return data;
  }

  const { data, error } = await admin
    .from("inventory_locations")
    .select("id, name, location_code")
    .eq("shop_id", shopId)
    .eq("status", "ACTIVE")
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) handleDatabaseError(error);

  if (!data) {
    throw new OpeningStockError(
      "No active inventory location is available for this shop.",
      404,
      "ACTIVE_LOCATION_NOT_FOUND",
    );
  }

  return data;
}

export async function createOpeningStock(input: CreateOpeningStockInput) {
  const context = await requireShopPermission("inventory.opening.manage");

  const { variantId, unitId, idempotencyKey, notes } = input;

  validateUuid(variantId, "variant ID");
  validateUuid(unitId, "unit ID");

  if (
    typeof idempotencyKey !== "string" ||
    !idempotencyKey.trim() ||
    idempotencyKey.length > 200
  ) {
    throw new OpeningStockError(
      "A valid idempotency key is required.",
      400,
      "INVALID_IDEMPOTENCY_KEY",
    );
  }

  const enteredQuantity = validateQuantity(input.quantity);
  const admin = createAdminClient();

  const location = await getActiveInventoryLocation(
    admin,
    context.shopId,
    context.membership.id,
    context.userId,
  );

  // Verify that the variant belongs to this shop.
  const { data: variant, error: variantError } = await admin
    .from("catalogue_variants")
    .select("id, item_id, unit_id, variant_name, status")
    .eq("id", variantId)
    .eq("shop_id", context.shopId)
    .maybeSingle();

  if (variantError) handleDatabaseError(variantError);

  if (!variant || variant.status !== "ACTIVE") {
    throw new OpeningStockError(
      "The selected product variant is unavailable.",
      404,
      "VARIANT_NOT_FOUND",
    );
  }

  // Verify that the product is active and inventory-tracked.
  const { data: item, error: itemError } = await admin
    .from("catalogue_items")
    .select("id, name, item_type, track_inventory, status")
    .eq("id", variant.item_id)
    .eq("shop_id", context.shopId)
    .maybeSingle();

  if (itemError) handleDatabaseError(itemError);

  if (
    !item ||
    item.status !== "ACTIVE" ||
    !item.track_inventory ||
    item.item_type === "SERVICE"
  ) {
    throw new OpeningStockError(
      "Opening stock can only be recorded for active, inventory-tracked products.",
      400,
      "VARIANT_NOT_INVENTORY_TRACKED",
    );
  }

  // Find the selected unit configured for this variant.
  const { data: variantUnit, error: variantUnitError } = await admin
    .from("catalogue_variant_units")
    .select("unit_id, conversion_factor, is_base")
    .eq("shop_id", context.shopId)
    .eq("variant_id", variantId)
    .eq("unit_id", unitId)
    .maybeSingle();

  if (variantUnitError) handleDatabaseError(variantUnitError);

  if (!variantUnit) {
    throw new OpeningStockError(
      "The selected unit is not configured for this product variant.",
      400,
      "INVALID_VARIANT_UNIT",
    );
  }

  // Verify that the selected measurement unit is active and belongs
  // either to this shop or to the shared/global unit catalogue.
  const { data: measurementUnit, error: unitError } = await admin
    .from("measurement_units")
    .select("id, name, symbol, is_active, shop_id")
    .eq("id", unitId)
    .eq("is_active", true)
    .or(`shop_id.is.null,shop_id.eq.${context.shopId}`)
    .maybeSingle();

  if (unitError) handleDatabaseError(unitError);

  if (!measurementUnit) {
    throw new OpeningStockError(
      "The selected measurement unit is inactive or unavailable.",
      400,
      "MEASUREMENT_UNIT_UNAVAILABLE",
    );
  }

  const conversionFactor = String(variantUnit.conversion_factor);

  if (
    !/^\d+(\.\d+)?$/.test(conversionFactor) ||
    Number(conversionFactor) <= 0
  ) {
    throw new OpeningStockError(
      "The selected unit has an invalid conversion factor.",
      400,
      "INVALID_CONVERSION_FACTOR",
    );
  }

  // Convert the entered quantity into the variant's base unit.
  const baseQuantity = multiplyDecimals(enteredQuantity, conversionFactor);

  if (!/^\d{1,14}(\.\d{1,4})?$/.test(baseQuantity)) {
    throw new OpeningStockError(
      "Converted opening stock quantity exceeds the supported precision of 4 decimal places.",
      400,
      "INVALID_CONVERTED_QUANTITY",
    );
  }

  if (Number(baseQuantity) <= 0) {
    throw new OpeningStockError(
      "The converted opening stock quantity must be greater than zero.",
      400,
      "INVALID_CONVERTED_QUANTITY",
    );
  }

  // The database function performs the transactional stock update,
  // duplicate protection and immutable movement insertion.
  const { data: movement, error: movementError } = await admin.rpc(
    "set_inventory_opening_stock",
    {
      p_shop_id: context.shopId,
      p_location_id: location.id,
      p_variant_id: variantId,
      p_quantity: baseQuantity,
      p_idempotency_key: idempotencyKey.trim(),
      p_created_by: context.userId,
      p_notes: notes?.trim() || null,
    },
  );

  if (movementError) handleDatabaseError(movementError);

  return {
    movement,
    product: {
      id: item.id,
      name: item.name,
      variantId: variant.id,
      variantName: variant.variant_name,
    },
    location,
    enteredQuantity,
    enteredUnit: {
      id: measurementUnit.id,
      name: measurementUnit.name,
      symbol: measurementUnit.symbol,
    },
    baseQuantity,
    baseUnitId: variant.unit_id,
    conversionFactor,
  };
}

export async function getOpeningStockOptions() {
  const context = await requireShopPermission("inventory.opening.manage");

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
    .order("name", { ascending: true });

  if (itemsError) handleDatabaseError(itemsError);

  const itemList = items ?? [];

  if (itemList.length === 0) {
    return {
      location,
      variants: [],
    };
  }

  const itemIds = itemList.map((item) => item.id);

  const { data: variants, error: variantsError } = await admin
    .from("catalogue_variants")
    .select("id, item_id, variant_name, sku, unit_id")
    .eq("shop_id", context.shopId)
    .eq("status", "ACTIVE")
    .in("item_id", itemIds)
    .order("variant_name", { ascending: true });

  if (variantsError) handleDatabaseError(variantsError);

  const variantList = variants ?? [];

  if (variantList.length === 0) {
    return {
      location,
      variants: [],
    };
  }

  const variantIds = variantList.map((variant) => variant.id);

  const { data: variantUnits, error: variantUnitsError } = await admin
    .from("catalogue_variant_units")
    .select("variant_id, unit_id, conversion_factor, is_base")
    .eq("shop_id", context.shopId)
    .in("variant_id", variantIds);

  if (variantUnitsError) handleDatabaseError(variantUnitsError);

  const unitIds = [
    ...new Set([
      ...variantList.map((variant) => variant.unit_id),
      ...(variantUnits ?? []).map((unit) => unit.unit_id),
    ]),
  ];

  const { data: measurementUnits, error: unitsError } = await admin
    .from("measurement_units")
    .select("id, name, symbol, is_active, shop_id")
    .in("id", unitIds)
    .eq("is_active", true)
    .or(`shop_id.is.null,shop_id.eq.${context.shopId}`);

  if (unitsError) handleDatabaseError(unitsError);

  const { data: existingMovements, error: movementsError } = await admin
    .from("inventory_movements")
    .select("variant_id")
    .eq("shop_id", context.shopId)
    .eq("location_id", location.id)
    .in("variant_id", variantIds);

  if (movementsError) handleDatabaseError(movementsError);

  const unitMap = new Map(
    (measurementUnits ?? []).map((unit) => [unit.id, unit]),
  );

  const itemMap = new Map(itemList.map((item) => [item.id, item]));

  const movementVariantIds = new Set(
    (existingMovements ?? []).map((movement) => movement.variant_id),
  );

  const variantUnitMap = new Map<string, typeof variantUnits>();

  for (const unit of variantUnits ?? []) {
    const current = variantUnitMap.get(unit.variant_id) ?? [];
    current.push(unit);
    variantUnitMap.set(unit.variant_id, current);
  }

  return {
    location,
    variants: variantList.map((variant) => {
      const item = itemMap.get(variant.item_id);

      const configuredUnits = variantUnitMap.get(variant.id) ?? [];

      const availableUnits = configuredUnits
        .map((configuredUnit) => {
          const unit = unitMap.get(configuredUnit.unit_id);

          if (!unit) return null;

          return {
            id: unit.id,
            name: unit.name,
            symbol: unit.symbol,
            conversionFactor: String(configuredUnit.conversion_factor),
            isBase: configuredUnit.is_base,
          };
        })
        .filter((unit) => unit !== null);

      const hasBaseUnit = availableUnits.some((unit) => unit.isBase);

      return {
        id: variant.id,
        itemId: variant.item_id,
        itemName: item?.name ?? "Unknown product",
        variantName: variant.variant_name,
        sku: variant.sku,
        baseUnitId: variant.unit_id,
        units: availableUnits,
        hasBaseUnit,
        canSetOpeningStock: hasBaseUnit && !movementVariantIds.has(variant.id),
        openingStockUnavailableReason: !hasBaseUnit
          ? "Base measurement unit is not configured."
          : movementVariantIds.has(variant.id)
            ? "Stock movements already exist at this location."
            : null,
      };
    }),
  };
}
