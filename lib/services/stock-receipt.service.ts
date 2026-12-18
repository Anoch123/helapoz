
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import {
  validateQuantity,
  validateNotes,
  validateReferenceType,
  validateReferenceId,
  validateConversionFactor,
  multiplyDecimals,
  isValidUuid,
  QUANTITY_REGEX,
} from "@/lib/utils/helper-functions";

export class StockReceiptError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = "StockReceiptError";
  }
}

type CreateStockReceiptInput = {
  variantId: string;
  unitId: string;
  quantity: string | number;
  idempotencyKey: string;
  referenceType?: string | null;
  referenceId?: string | null;
  notes?: string | null;
};

function handleDatabaseError(error: {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
}): never {
  console.error("Stock receipt database error:", {
    code: error.code,
    message: error.message,
    details: error.details,
    hint: error.hint,
  });

  throw new StockReceiptError(
    "Unable to complete the stock receipt operation.",
    500,
    "STOCK_RECEIPT_DATABASE_ERROR",
  );
}

function validateUuid(value: string, field: string): void {
  if (typeof value !== "string" || !isValidUuid(value)) {
    throw new StockReceiptError(
      `Invalid ${field}.`,
      400,
      "VALIDATION_ERROR",
    );
  }
}

function makeError(message: string): StockReceiptError {
  return new StockReceiptError(message, 400, "INVALID_QUANTITY");
}

function makeConversionError(message: string): StockReceiptError {
  return new StockReceiptError(message, 400, "INVALID_CONVERSION_FACTOR");
}

function makeNotesError(message: string): StockReceiptError {
  return new StockReceiptError(message, 400, "INVALID_NOTES");
}

function makeRefError(message: string): StockReceiptError {
  return new StockReceiptError(message, 400, "VALIDATION_ERROR");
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

  if (membershipError) {
    handleDatabaseError(membershipError);
  }

  if (!membership) {
    throw new StockReceiptError(
      "Your active shop membership could not be verified.",
      403,
      "MEMBERSHIP_NOT_FOUND",
    );
  }

  const selectedLocationId =
    membership.active_inventory_location_id;

  if (selectedLocationId) {
    const { data, error } = await admin
      .from("inventory_locations")
      .select("id, name, location_code")
      .eq("id", selectedLocationId)
      .eq("shop_id", shopId)
      .eq("status", "ACTIVE")
      .maybeSingle();

    if (error) {
      handleDatabaseError(error);
    }

    if (data) {
      return data;
    }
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

  if (error) {
    handleDatabaseError(error);
  }

  if (!data) {
    throw new StockReceiptError(
      "No active inventory location is available for this shop.",
      404,
      "ACTIVE_LOCATION_NOT_FOUND",
    );
  }

  return data;
}

export async function createStockReceipt(
  input: CreateStockReceiptInput,
) {
  const context = await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_RECEIPTS_ADD);

  const {
    variantId,
    unitId,
    idempotencyKey,
    referenceType,
    referenceId,
    notes,
  } = input;

  validateUuid(variantId, "variant ID");
  validateUuid(unitId, "unit ID");

  if (
    typeof idempotencyKey !== "string" ||
    !idempotencyKey.trim() ||
    idempotencyKey.trim().length > 200
  ) {
    throw new StockReceiptError(
      "A valid idempotency key is required.",
      400,
      "INVALID_IDEMPOTENCY_KEY",
    );
  }

  const validatedReferenceType =
    validateReferenceType(referenceType, makeRefError);

  const validatedReferenceId =
    validateReferenceId(referenceId, makeRefError);

  const enteredQuantity = validateQuantity(input.quantity, makeError);
  const validatedNotes = validateNotes(notes, makeNotesError);

  const admin = createAdminClient();

  const location = await getActiveInventoryLocation(
    admin,
    context.shopId,
    context.membership.id,
    context.userId,
  );

  // Verify the variant belongs to this shop and is active.
  const { data: variant, error: variantError } = await admin
    .from("catalogue_variants")
    .select("id, item_id, unit_id, variant_name, status")
    .eq("id", variantId)
    .eq("shop_id", context.shopId)
    .maybeSingle();

  if (variantError) {
    handleDatabaseError(variantError);
  }

  if (!variant || variant.status !== "ACTIVE") {
    throw new StockReceiptError(
      "The selected product variant is unavailable.",
      404,
      "VARIANT_NOT_FOUND",
    );
  }

  // Verify the product is active and inventory-tracked.
  const { data: item, error: itemError } = await admin
    .from("catalogue_items")
    .select("id, name, item_type, track_inventory, status")
    .eq("id", variant.item_id)
    .eq("shop_id", context.shopId)
    .maybeSingle();

  if (itemError) {
    handleDatabaseError(itemError);
  }

  if (
    !item ||
    item.status !== "ACTIVE" ||
    !item.track_inventory ||
    item.item_type === "SERVICE"
  ) {
    throw new StockReceiptError(
      "Stock receipts are only allowed for active, inventory-tracked products.",
      400,
      "VARIANT_NOT_INVENTORY_TRACKED",
    );
  }

  // Verify the selected unit is configured for purchasing.
  const { data: variantUnit, error: variantUnitError } =
    await admin
      .from("catalogue_variant_units")
      .select(
        "unit_id, conversion_factor, is_base, is_purchasable",
      )
      .eq("shop_id", context.shopId)
      .eq("variant_id", variantId)
      .eq("unit_id", unitId)
      .maybeSingle();

  if (variantUnitError) {
    handleDatabaseError(variantUnitError);
  }

  if (!variantUnit || !variantUnit.is_purchasable) {
    throw new StockReceiptError(
      "The selected unit is not configured as a purchasable unit for this product.",
      400,
      "UNIT_NOT_PURCHASABLE",
    );
  }

  // Verify the measurement unit is active and belongs to this shop
  // or the global unit catalogue.
  const { data: measurementUnit, error: unitError } =
    await admin
      .from("measurement_units")
      .select("id, name, symbol, is_active, shop_id")
      .eq("id", unitId)
      .eq("is_active", true)
      .or(`shop_id.is.null,shop_id.eq.${context.shopId}`)
      .maybeSingle();

  if (unitError) {
    handleDatabaseError(unitError);
  }

  if (!measurementUnit) {
    throw new StockReceiptError(
      "The selected measurement unit is inactive or unavailable.",
      400,
      "MEASUREMENT_UNIT_UNAVAILABLE",
    );
  }

  const conversionFactor = validateConversionFactor(
    variantUnit.conversion_factor,
    makeConversionError,
  );

  // Convert the received quantity into the variant's base unit.
  const baseQuantity = multiplyDecimals(
    enteredQuantity,
    conversionFactor,
  );

  // NUMERIC(18,4): maximum 14 integer digits and 4 decimal places.
  if (!QUANTITY_REGEX.test(baseQuantity)) {
    throw new StockReceiptError(
      "Converted receipt quantity exceeds the supported precision of 4 decimal places.",
      400,
      "INVALID_CONVERTED_QUANTITY",
    );
  }

  if (!/[1-9]/.test(baseQuantity)) {
    throw new StockReceiptError(
      "The converted receipt quantity must be greater than zero.",
      400,
      "INVALID_CONVERTED_QUANTITY",
    );
  }

  // The database function handles the transactional balance update,
  // idempotency protection and immutable movement insertion.
  const { data: movement, error: movementError } =
    await admin.rpc("receive_inventory_stock", {
      p_shop_id: context.shopId,
      p_location_id: location.id,
      p_variant_id: variantId,
      p_quantity: baseQuantity,
      p_idempotency_key: idempotencyKey.trim(),
      p_created_by: context.userId,
      p_reference_type: validatedReferenceType,
      p_reference_id: validatedReferenceId,
      p_notes: validatedNotes,
    });

  if (movementError) {
    handleDatabaseError(movementError);
  }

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

export async function getStockReceiptOptions() {
  const context = await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_RECEIPTS_ADD);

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

  if (itemsError) {
    handleDatabaseError(itemsError);
  }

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

  if (variantsError) {
    handleDatabaseError(variantsError);
  }

  const variantList = variants ?? [];

  if (variantList.length === 0) {
    return {
      location,
      variants: [],
    };
  }

  const variantIds = variantList.map((variant) => variant.id);

  // Get current stock for all variants at the active inventory location.
  const {
    data: stockBalances,
    error: stockBalancesError,
  } = await admin
    .from("inventory_balances")
    .select("variant_id, quantity_on_hand")
    .eq("shop_id", context.shopId)
    .eq("location_id", location.id)
    .in("variant_id", variantIds);

  if (stockBalancesError) {
    handleDatabaseError(stockBalancesError);
  }

  const stockBalanceMap = new Map<string, string>(
    (stockBalances ?? []).map((balance) => [
      balance.variant_id,
      String(balance.quantity_on_hand ?? "0"),
    ]),
  );

  // Receipts can use only units enabled for purchasing.
  const { data: variantUnits, error: variantUnitsError } =
    await admin
      .from("catalogue_variant_units")
      .select(
        "variant_id, unit_id, conversion_factor, is_base, is_purchasable",
      )
      .eq("shop_id", context.shopId)
      .in("variant_id", variantIds)
      .eq("is_purchasable", true);

  if (variantUnitsError) {
    handleDatabaseError(variantUnitsError);
  }

  const purchasableUnitIds = [
    ...new Set(
      (variantUnits ?? []).map((unit) => unit.unit_id),
    ),
  ];

  const itemMap = new Map(
    itemList.map((item) => [item.id, item]),
  );

  // Return variants even when they have no purchasable units.
  if (purchasableUnitIds.length === 0) {
    return {
      location,
      variants: variantList.map((variant) => {
        const item = itemMap.get(variant.item_id);

        return {
          id: variant.id,
          itemId: variant.item_id,
          itemName: item?.name ?? "Unknown product",
          variantName: variant.variant_name,
          sku: variant.sku,
          baseUnitId: variant.unit_id,
          units: [],
          canReceive: false,
          receiptUnavailableReason:
            "No purchasable units are configured for this variant.",
          currentStock:
            stockBalanceMap.get(variant.id) ?? "0",
        };
      }),
    };
  }

  const { data: measurementUnits, error: unitsError } = await admin
    .from("measurement_units")
    .select("id, name, symbol, is_active, shop_id")
    .in("id", purchasableUnitIds)
    .eq("is_active", true)
    .or(`shop_id.is.null,shop_id.eq.${context.shopId}`);

  if (unitsError) {
    handleDatabaseError(unitsError);
  }

  const unitMap = new Map(
    (measurementUnits ?? []).map((unit) => [unit.id, unit]),
  );

  const variantUnitMap = new Map<
    string,
    NonNullable<typeof variantUnits>
  >();

  for (const configuredUnit of variantUnits ?? []) {
    const current =
      variantUnitMap.get(configuredUnit.variant_id) ?? [];

    current.push(configuredUnit);
    variantUnitMap.set(configuredUnit.variant_id, current);
  }

  return {
    location,
    variants: variantList.map((variant) => {
      const item = itemMap.get(variant.item_id);

      const configuredUnits =
        variantUnitMap.get(variant.id) ?? [];

      const availableUnits = configuredUnits
        .map((configuredUnit) => {
          const unit = unitMap.get(configuredUnit.unit_id);

          if (!unit) {
            return null;
          }

          return {
            id: unit.id,
            name: unit.name,
            symbol: unit.symbol,
            conversionFactor: String(
              configuredUnit.conversion_factor,
            ),
            isBase: configuredUnit.is_base,
          };
        })
        .filter((unit) => unit !== null);

      return {
        id: variant.id,
        itemId: variant.item_id,
        itemName: item?.name ?? "Unknown product",
        variantName: variant.variant_name,
        sku: variant.sku,
        baseUnitId: variant.unit_id,
        units: availableUnits,
        canReceive: availableUnits.length > 0,
        receiptUnavailableReason:
          availableUnits.length > 0
            ? null
            : "No active purchasable units are configured for this variant.",
        // Current quantity at the selected inventory location.
        currentStock:
          stockBalanceMap.get(variant.id) ?? "0",
      };
    }),
  };
}
