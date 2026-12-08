
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

import {
  createCatalogueVariantSchema,
  updateCatalogueVariantSchema,
  updateCatalogueVariantStatusSchema,
  createCatalogueItemAttributeSchema,
  updateCatalogueItemAttributeSchema,
} from "@/lib/validations/catalogue-variant.schema";

import type {
  CatalogueVariant,
  CatalogueItemAttribute,
  CatalogueVariantAttributeValue,
  CatalogueVariantPrice,
  CataloguePriceList,
  CatalogueMeasurementUnit,
} from "@/lib/types/helper.type";

import { requireShopContext } from "./require-shop-context.service";

export class CatalogueVariantError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = "CatalogueVariantError";
  }
}

const VARIANT_SELECT = `
  id,
  shop_id,
  item_id,
  unit_id,
  variant_name,
  sku,
  barcode,
  cost_price,
  is_default,
  status,
  created_at,
  updated_at
`;

const ATTRIBUTE_SELECT = `
  id,
  shop_id,
  item_id,
  attribute_name,
  is_required,
  display_order,
  created_at,
  updated_at
`;

const VARIANT_VALUE_SELECT = `
  id,
  shop_id,
  item_id,
  variant_id,
  attribute_id,
  attribute_value,
  created_at,
  updated_at
`;

const VARIANT_PRICE_SELECT = `
  id,
  shop_id,
  variant_id,
  price_list_id,
  selling_price,
  created_at,
  updated_at
`;

function handleDatabaseError(error: {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
}): never {
  console.error("Catalogue variant database error:", {
    code: error.code,
    message: error.message,
    details: error.details,
    hint: error.hint,
  });

  if (error.code === "23505") {
    const message = error.message ?? "";

    if (message.includes("catalogue_variants_shop_sku_unique")) {
      throw new CatalogueVariantError(
        "This SKU is already used by another variant.",
        409,
        "VARIANT_SKU_EXISTS",
      );
    }

    if (message.includes("catalogue_variants_shop_barcode_unique")) {
      throw new CatalogueVariantError(
        "This barcode is already used by another variant.",
        409,
        "VARIANT_BARCODE_EXISTS",
      );
    }

    if (message.includes("catalogue_variants_one_default_per_item")) {
      throw new CatalogueVariantError(
        "This item already has a default variant.",
        409,
        "DEFAULT_VARIANT_EXISTS",
      );
    }

    if (message.includes("catalogue_item_attributes_name_unique")) {
      throw new CatalogueVariantError(
        "An attribute with this name already exists for this item.",
        409,
        "ATTRIBUTE_NAME_EXISTS",
      );
    }

    if (message.includes("catalogue_variant_attribute_values_unique")) {
      throw new CatalogueVariantError(
        "A value already exists for this variant and attribute.",
        409,
        "VARIANT_ATTRIBUTE_VALUE_EXISTS",
      );
    }

    if (message.includes("catalogue_variant_prices_unique")) {
      throw new CatalogueVariantError(
        "A price already exists for this variant and price list.",
        409,
        "VARIANT_PRICE_EXISTS",
      );
    }

    throw new CatalogueVariantError(
      "A record with the same unique details already exists.",
      409,
      "VARIANT_ALREADY_EXISTS",
    );
  }

  if (error.code === "23503") {
    throw new CatalogueVariantError(
      "A selected reference is unavailable or belongs to another record.",
      409,
      "VARIANT_REFERENCE_ERROR",
    );
  }

  if (error.code === "23514") {
    throw new CatalogueVariantError(
      "The supplied details violate a database constraint.",
      400,
      "VARIANT_CONSTRAINT_ERROR",
    );
  }

  throw new CatalogueVariantError(
    "Unable to complete the catalogue variant operation.",
    500,
    "VARIANT_DATABASE_ERROR",
  );
}

function validateInput<T>(
  schema: {
    safeParse: (input: unknown) =>
      | { success: true; data: T }
      | {
          success: false;
          error: { issues: { message: string }[] };
        };
  },
  input: unknown,
  fallbackMessage: string,
): T {
  const parsed = schema.safeParse(input);

  if (!parsed.success) {
    throw new CatalogueVariantError(
      parsed.error.issues[0]?.message ?? fallbackMessage,
      400,
      "VALIDATION_ERROR",
    );
  }

  return parsed.data;
}

async function validateActiveItem(
  shopId: string,
  itemId: string,
): Promise<void> {
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("catalogue_items")
    .select("id")
    .eq("shop_id", shopId)
    .eq("id", itemId)
    .eq("status", "ACTIVE")
    .maybeSingle();

  if (error) handleDatabaseError(error);

  if (!data) {
    throw new CatalogueVariantError(
      "The catalogue item is unavailable.",
      404,
      "ITEM_NOT_FOUND",
    );
  }
}

async function getExistingVariant(
  shopId: string,
  variantId: string,
): Promise<CatalogueVariant> {
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("catalogue_variants")
    .select(VARIANT_SELECT)
    .eq("shop_id", shopId)
    .eq("id", variantId)
    .maybeSingle();

  if (error) handleDatabaseError(error);

  if (!data) {
    throw new CatalogueVariantError(
      "Catalogue variant not found.",
      404,
      "VARIANT_NOT_FOUND",
    );
  }

  return data as unknown as CatalogueVariant;
}

async function validateActiveUnit(
  shopId: string,
  unitId: string,
): Promise<void> {
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("measurement_units")
    .select("id")
    .eq("id", unitId)
    .eq("is_active", true)
    .or(`shop_id.is.null,shop_id.eq.${shopId}`)
    .maybeSingle();

  if (error) handleDatabaseError(error);

  if (!data) {
    throw new CatalogueVariantError(
      "The selected measurement unit is unavailable.",
      400,
      "INVALID_MEASUREMENT_UNIT",
    );
  }
}

async function validateActivePriceList(
  shopId: string,
  priceListId: string,
): Promise<void> {
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("price_lists")
    .select("id")
    .eq("shop_id", shopId)
    .eq("id", priceListId)
    .eq("status", "ACTIVE")
    .maybeSingle();

  if (error) handleDatabaseError(error);

  if (!data) {
    throw new CatalogueVariantError(
      "The selected price list is unavailable.",
      400,
      "INVALID_PRICE_LIST",
    );
  }
}

async function validateItemAttributes(
  shopId: string,
  itemId: string,
  attributeIds: string[],
): Promise<void> {
  if (attributeIds.length === 0) return;

  const uniqueIds = [...new Set(attributeIds)];

  if (uniqueIds.length !== attributeIds.length) {
    throw new CatalogueVariantError(
      "An attribute cannot be selected more than once.",
      400,
      "DUPLICATE_ATTRIBUTE",
    );
  }

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("catalogue_item_attributes")
    .select("id")
    .eq("shop_id", shopId)
    .eq("item_id", itemId)
    .in("id", uniqueIds);

  if (error) handleDatabaseError(error);

  if ((data ?? []).length !== uniqueIds.length) {
    throw new CatalogueVariantError(
      "One or more selected attributes are invalid for this item.",
      400,
      "INVALID_ITEM_ATTRIBUTE",
    );
  }
}

// ----------------------------------------------------
// VARIANTS
// ----------------------------------------------------

export async function listCatalogueVariants(
  itemId: string,
  includeArchived = false,
): Promise<CatalogueVariant[]> {
  const context = await requireShopContext();

  await validateActiveItem(context.shopId, itemId);

  const admin = createAdminClient();

  let query = admin
    .from("catalogue_variants")
    .select(VARIANT_SELECT)
    .eq("shop_id", context.shopId)
    .eq("item_id", itemId)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true });

  if (!includeArchived) {
    query = query.eq("status", "ACTIVE");
  }

  const { data, error } = await query;

  if (error) handleDatabaseError(error);

  return (data ?? []) as unknown as CatalogueVariant[];
}

export async function getCatalogueVariantById(
  variantId: string,
): Promise<CatalogueVariant> {
  const context = await requireShopContext();

  return getExistingVariant(context.shopId, variantId);
}

export async function createCatalogueVariant(
  itemId: string,
  input: unknown,
): Promise<CatalogueVariant> {
  const context = await requireShopContext();

  const parsed = validateInput(
    createCatalogueVariantSchema,
    input,
    "Invalid variant details.",
  );

  await validateActiveItem(context.shopId, itemId);
  await validateActiveUnit(context.shopId, parsed.unit_id);

  const admin = createAdminClient();

  // Insert initially as non-default. The default is assigned separately.
  const { data, error } = await admin
    .from("catalogue_variants")
    .insert({
      shop_id: context.shopId,
      item_id: itemId,
      unit_id: parsed.unit_id,
      variant_name: parsed.variant_name,
      sku: parsed.sku ?? null,
      barcode: parsed.barcode ?? null,
      cost_price: parsed.cost_price ?? null,
      is_default: false,
    })
    .select(VARIANT_SELECT)
    .single();

  if (error) handleDatabaseError(error);

  const variant = data as unknown as CatalogueVariant;

  if (parsed.is_default) {
    await setDefaultCatalogueVariant(variant.id);
  }

  return getExistingVariant(context.shopId, variant.id);
}

export async function updateCatalogueVariant(
  variantId: string,
  input: unknown,
): Promise<CatalogueVariant> {
  const context = await requireShopContext();

  const parsed = validateInput(
    updateCatalogueVariantSchema,
    input,
    "Invalid variant details.",
  );

  const existing = await getExistingVariant(
    context.shopId,
    variantId,
  );

  if (existing.status !== "ACTIVE") {
    throw new CatalogueVariantError(
      "Archived variants cannot be edited.",
      409,
      "VARIANT_ARCHIVED",
    );
  }

  if (parsed.unit_id) {
    await validateActiveUnit(context.shopId, parsed.unit_id);
  }

  const admin = createAdminClient();

  const updates: Record<string, unknown> = {};

  if (parsed.unit_id !== undefined) updates.unit_id = parsed.unit_id;
  if (parsed.variant_name !== undefined) {
    updates.variant_name = parsed.variant_name;
  }
  if (parsed.sku !== undefined) updates.sku = parsed.sku;
  if (parsed.barcode !== undefined) updates.barcode = parsed.barcode;
  if (parsed.cost_price !== undefined) {
    updates.cost_price = parsed.cost_price;
  }

  if (Object.keys(updates).length > 0) {
    const { error } = await admin
      .from("catalogue_variants")
      .update(updates)
      .eq("shop_id", context.shopId)
      .eq("id", variantId);

    if (error) handleDatabaseError(error);
  }

  if (parsed.is_default === true) {
    await setDefaultCatalogueVariant(variantId);
  }

  return getExistingVariant(context.shopId, variantId);
}

export async function setDefaultCatalogueVariant(
  variantId: string,
): Promise<CatalogueVariant> {
  const context = await requireShopContext();

  const existing = await getExistingVariant(
    context.shopId,
    variantId,
  );

  if (existing.status !== "ACTIVE") {
    throw new CatalogueVariantError(
      "An archived variant cannot be the default variant.",
      400,
      "ARCHIVED_VARIANT_CANNOT_BE_DEFAULT",
    );
  }

  const admin = createAdminClient();

  // Clear the previous default before assigning the new one.
  const { error: clearError } = await admin
    .from("catalogue_variants")
    .update({ is_default: false })
    .eq("shop_id", context.shopId)
    .eq("item_id", existing.item_id)
    .eq("is_default", true);

  if (clearError) handleDatabaseError(clearError);

  const { error: setError } = await admin
    .from("catalogue_variants")
    .update({ is_default: true })
    .eq("shop_id", context.shopId)
    .eq("id", variantId);

  if (setError) handleDatabaseError(setError);

  return getExistingVariant(context.shopId, variantId);
}

export async function updateCatalogueVariantStatus(
  variantId: string,
  input: unknown,
): Promise<CatalogueVariant> {
  const context = await requireShopContext();

  const parsed = validateInput(
    updateCatalogueVariantStatusSchema,
    input,
    "Invalid variant status.",
  );

  const existing = await getExistingVariant(
    context.shopId,
    variantId,
  );

  if (existing.status === parsed.status) {
    throw new CatalogueVariantError(
      `Variant is already ${parsed.status.toLowerCase()}.`,
      409,
      "VARIANT_STATUS_UNCHANGED",
    );
  }

  if (parsed.status === "ARCHIVED" && existing.is_default) {
    throw new CatalogueVariantError(
      "Choose another default variant before archiving this variant.",
      409,
      "DEFAULT_VARIANT_CANNOT_BE_ARCHIVED",
    );
  }

  const admin = createAdminClient();

  const { error } = await admin
    .from("catalogue_variants")
    .update({ status: parsed.status })
    .eq("shop_id", context.shopId)
    .eq("id", variantId);

  if (error) handleDatabaseError(error);

  return getExistingVariant(context.shopId, variantId);
}

// ----------------------------------------------------
// ITEM ATTRIBUTE DEFINITIONS
// ----------------------------------------------------

export async function listCatalogueItemAttributes(
  itemId: string,
): Promise<CatalogueItemAttribute[]> {
  const context = await requireShopContext();

  await validateActiveItem(context.shopId, itemId);

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("catalogue_item_attributes")
    .select(ATTRIBUTE_SELECT)
    .eq("shop_id", context.shopId)
    .eq("item_id", itemId)
    .order("display_order", { ascending: true })
    .order("attribute_name", { ascending: true });

  if (error) handleDatabaseError(error);

  return (data ?? []) as unknown as CatalogueItemAttribute[];
}

export async function createCatalogueItemAttribute(
  itemId: string,
  input: unknown,
): Promise<CatalogueItemAttribute> {
  const context = await requireShopContext();

  const parsed = validateInput(
    createCatalogueItemAttributeSchema,
    input,
    "Invalid attribute details.",
  );

  await validateActiveItem(context.shopId, itemId);

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("catalogue_item_attributes")
    .insert({
      shop_id: context.shopId,
      item_id: itemId,
      attribute_name: parsed.attribute_name,
      is_required: parsed.is_required ?? false,
      display_order: parsed.display_order ?? 0,
    })
    .select(ATTRIBUTE_SELECT)
    .single();

  if (error) handleDatabaseError(error);

  return data as unknown as CatalogueItemAttribute;
}

export async function updateCatalogueItemAttribute(
  attributeId: string,
  input: unknown,
): Promise<CatalogueItemAttribute> {
  const context = await requireShopContext();

  const parsed = validateInput(
    updateCatalogueItemAttributeSchema,
    input,
    "Invalid attribute details.",
  );

  const admin = createAdminClient();

  const { data: existing, error: existingError } = await admin
    .from("catalogue_item_attributes")
    .select(ATTRIBUTE_SELECT)
    .eq("shop_id", context.shopId)
    .eq("id", attributeId)
    .maybeSingle();

  if (existingError) handleDatabaseError(existingError);

  if (!existing) {
    throw new CatalogueVariantError(
      "Item attribute not found.",
      404,
      "ITEM_ATTRIBUTE_NOT_FOUND",
    );
  }

  const { data, error } = await admin
    .from("catalogue_item_attributes")
    .update(parsed)
    .eq("shop_id", context.shopId)
    .eq("id", attributeId)
    .select(ATTRIBUTE_SELECT)
    .single();

  if (error) handleDatabaseError(error);

  return data as unknown as CatalogueItemAttribute;
}

// ----------------------------------------------------
// VARIANT ATTRIBUTE VALUES
// ----------------------------------------------------

export async function listVariantAttributeValues(
  variantId: string,
): Promise<CatalogueVariantAttributeValue[]> {
  const context = await requireShopContext();

  await getExistingVariant(context.shopId, variantId);

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("catalogue_variant_attribute_values")
    .select(VARIANT_VALUE_SELECT)
    .eq("shop_id", context.shopId)
    .eq("variant_id", variantId);

  if (error) handleDatabaseError(error);

  return (data ?? []) as unknown as CatalogueVariantAttributeValue[];
}

export async function saveVariantAttributeValues(
  variantId: string,
  values: {
    attribute_id: string;
    attribute_value: string;
  }[],
): Promise<CatalogueVariantAttributeValue[]> {
  const context = await requireShopContext();

  const variant = await getExistingVariant(
    context.shopId,
    variantId,
  );

  if (variant.status !== "ACTIVE") {
    throw new CatalogueVariantError(
      "Archived variants cannot be edited.",
      409,
      "VARIANT_ARCHIVED",
    );
  }

  const attributeIds = values.map((value) => value.attribute_id);

  await validateItemAttributes(
    context.shopId,
    variant.item_id,
    attributeIds,
  );

  const normalizedValues = values.map((value) => ({
    shop_id: context.shopId,
    item_id: variant.item_id,
    variant_id: variantId,
    attribute_id: value.attribute_id,
    attribute_value: value.attribute_value.trim(),
  }));

  const admin = createAdminClient();

  if (normalizedValues.length > 0) {
    const { error } = await admin
      .from("catalogue_variant_attribute_values")
      .upsert(normalizedValues, {
        onConflict: "shop_id,variant_id,attribute_id",
      });

    if (error) handleDatabaseError(error);
  }

  const { data, error } = await admin
    .from("catalogue_variant_attribute_values")
    .select(VARIANT_VALUE_SELECT)
    .eq("shop_id", context.shopId)
    .eq("variant_id", variantId);

  if (error) handleDatabaseError(error);

  return (data ?? []) as unknown as CatalogueVariantAttributeValue[];
}

// ----------------------------------------------------
// VARIANT PRICES
// ----------------------------------------------------

export async function listVariantPrices(
  variantId: string,
): Promise<CatalogueVariantPrice[]> {
  const context = await requireShopContext();

  await getExistingVariant(context.shopId, variantId);

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("catalogue_variant_prices")
    .select(VARIANT_PRICE_SELECT)
    .eq("shop_id", context.shopId)
    .eq("variant_id", variantId);

  if (error) handleDatabaseError(error);

  return (data ?? []) as unknown as CatalogueVariantPrice[];
}

export async function saveVariantPrice(
  variantId: string,
  input: {
    price_list_id: string;
    selling_price: number;
  },
): Promise<CatalogueVariantPrice> {
  const context = await requireShopContext();

  const variant = await getExistingVariant(
    context.shopId,
    variantId,
  );

  if (variant.status !== "ACTIVE") {
    throw new CatalogueVariantError(
      "Archived variants cannot have their prices changed.",
      409,
      "VARIANT_ARCHIVED",
    );
  }

  if (
    !Number.isFinite(input.selling_price) ||
    input.selling_price < 0
  ) {
    throw new CatalogueVariantError(
      "Selling price must be a valid non-negative number.",
      400,
      "INVALID_SELLING_PRICE",
    );
  }

  await validateActivePriceList(
    context.shopId,
    input.price_list_id,
  );

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("catalogue_variant_prices")
    .upsert(
      {
        shop_id: context.shopId,
        variant_id: variantId,
        price_list_id: input.price_list_id,
        selling_price: input.selling_price,
      },
      {
        onConflict: "shop_id,variant_id,price_list_id",
      },
    )
    .select(VARIANT_PRICE_SELECT)
    .single();

  if (error) handleDatabaseError(error);

  return data as unknown as CatalogueVariantPrice;
}

export async function deleteVariantPrice(
  variantId: string,
  priceListId: string,
): Promise<void> {
  const context = await requireShopContext();

  await getExistingVariant(context.shopId, variantId);

  const admin = createAdminClient();

  const { error } = await admin
    .from("catalogue_variant_prices")
    .delete()
    .eq("shop_id", context.shopId)
    .eq("variant_id", variantId)
    .eq("price_list_id", priceListId);

  if (error) handleDatabaseError(error);
}
