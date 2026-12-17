
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

import {
  createCatalogueProductsSchema,
  updateCatalogueProductsSchema,
} from "@/lib/validations/catalogue-products.schema";

import type {
  CatalogueProducts,
  CatalogueProductsListParams,
  CatalogueProductsStatus,
} from "@/lib/types/helper.type";

import { requireShopContext } from "./require-shop-context.service";

// =====================================================
// TYPES
// =====================================================

type DatabaseError = {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
};

type MeasurementUnit = {
  id: string;
  shop_id: string | null;
  code: string;
  name: string;
  symbol: string;
  dimension: string;
  is_active: boolean;
};

type ProductVariantAttribute = {
  attribute_name: string;
  attribute_value: string;
};

type ProductVariantUnit = {
  id: string;
  unit_id: string;
  unit: MeasurementUnit | null;
  conversion_factor: number;
  is_base: boolean;
  is_sellable: boolean;
  is_purchasable: boolean;
};

type ProductVariantDetail = {
  id: string;
  shop_id: string;
  item_id: string;
  unit_id: string;
  variant_name: string;
  sku: string | null;
  barcode: string | null;
  cost_price: number | null;
  is_default: boolean;
  status: CatalogueProductsStatus;
  attributes: ProductVariantAttribute[];
  units: ProductVariantUnit[];
};

type CatalogueProductDetail = Omit<CatalogueProducts, "variants"> & {
  variants: ProductVariantDetail[];
};

type VariantSaveInput = {
  id?: string;
  variant_name: string;
  sku?: string | null;
  barcode?: string | null;
  cost_price?: number | null;
  unit_id: string;
  attributes: ProductVariantAttribute[];
  additional_units: Array<{
    unit_id: string;
    conversion_factor: number;
    is_sellable: boolean;
    is_purchasable: boolean;
  }>;
};

type RpcResult = {
  success: boolean;
  product_id: string;
  variant_ids: string[];
};

export class ProductError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = "ProductError";
  }
}

const PRODUCT_SELECT = `
  id,
  shop_id,
  category_id,
  brand_id,
  name,
  description,
  product_code,
  sku,
  barcode,
  manufacturer,
  model,
  purchase_price,
  selling_price,
  wholesale_price,
  discount_type,
  discount_value,
  tax_rate,
  tax_inclusive,
  specifications,
  weight,
  dimensions,
  warranty_period,
  expiry_date,
  notes,
  status,
  created_at,
  updated_at
`;

// =====================================================
// DATABASE ERROR HANDLING
// =====================================================

function handleDatabaseError(error: DatabaseError): never {
  console.error("Product database error:", {
    code: error.code,
    message: error.message,
    details: error.details,
    hint: error.hint,
  });

  if (error.code === "23505") {
    throw new ProductError(
      "A product with the same product code, SKU or barcode already exists.",
      409,
      "PRODUCT_ALREADY_EXISTS",
    );
  }

  if (error.code === "23503") {
    throw new ProductError(
      "A selected category, brand, variant or measurement unit is unavailable.",
      409,
      "PRODUCT_REFERENCE_ERROR",
    );
  }

  if (error.code === "23514") {
    throw new ProductError(
      "The product details violate a database constraint.",
      400,
      "PRODUCT_CONSTRAINT_ERROR",
    );
  }

  throw new ProductError(
    "Unable to complete the product operation.",
    500,
    "PRODUCT_DATABASE_ERROR",
  );
}

function handleRpcError(error: DatabaseError): never {
  const message = error.message ?? "";

  console.error("Product RPC error:", {
    code: error.code,
    message,
    details: error.details,
    hint: error.hint,
  });

  if (error.code === "23505") {
    return handleDatabaseError(error);
  }

  if (error.code === "23503" || error.code === "23514") {
    return handleDatabaseError(error);
  }

  if (message.includes("Product not found")) {
    throw new ProductError(
      "Product not found.",
      404,
      "PRODUCT_NOT_FOUND",
    );
  }

  if (message.includes("category")) {
    throw new ProductError(
      "The selected category is unavailable.",
      400,
      "INVALID_PRODUCT_CATEGORY",
    );
  }

  if (message.includes("brand")) {
    throw new ProductError(
      "The selected brand is unavailable.",
      400,
      "INVALID_PRODUCT_BRAND",
    );
  }

  if (message.includes("measurement unit")) {
    throw new ProductError(
      message,
      400,
      "INVALID_MEASUREMENT_UNIT",
    );
  }

  if (
    message.includes("base unit") ||
    message.includes("variant")
  ) {
    throw new ProductError(
      message,
      400,
      "INVALID_PRODUCT_VARIANT",
    );
  }

  if (
    message.includes("price") ||
    message.includes("Product Code") ||
    message.includes("SKU")
  ) {
    throw new ProductError(
      message,
      400,
      "PRODUCT_VALIDATION_ERROR",
    );
  }

  throw new ProductError(
    "Unable to save product and its variants.",
    500,
    "PRODUCT_SAVE_ERROR",
  );
}

// =====================================================
// SEARCH HELPERS
// =====================================================

function escapePostgrestSearch(value: string): string {
  return value
    .trim()
    .replace(/[\\,()]/g, "\\$&")
    .replace(/[%_]/g, "\\$&");
}

// =====================================================
// PAGINATION HELPERS
// =====================================================

function safeInteger(
  value: number | undefined,
  fallback: number,
  minimum: number,
  maximum?: number,
): number {
  const parsed =
    typeof value === "number" && Number.isFinite(value)
      ? Math.floor(value)
      : fallback;

  const lowerBound = Math.max(minimum, parsed);

  return maximum === undefined
    ? lowerBound
    : Math.min(maximum, lowerBound);
}

// =====================================================
// REFERENCE VALIDATION
// =====================================================

async function validateActiveCategory(
  shopId: string,
  categoryId: string | null | undefined,
): Promise<void> {
  if (!categoryId) return;

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("catalogue_categories")
    .select("id")
    .eq("shop_id", shopId)
    .eq("id", categoryId)
    .eq("status", "ACTIVE")
    .maybeSingle();

  if (error) handleDatabaseError(error);

  if (!data) {
    throw new ProductError(
      "The selected category is unavailable.",
      400,
      "INVALID_PRODUCT_CATEGORY",
    );
  }
}

async function validateActiveBrand(
  shopId: string,
  brandId: string | null | undefined,
): Promise<void> {
  if (!brandId) return;

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("catalogue_brands")
    .select("id")
    .eq("shop_id", shopId)
    .eq("id", brandId)
    .eq("status", "ACTIVE")
    .maybeSingle();

  if (error) handleDatabaseError(error);

  if (!data) {
    throw new ProductError(
      "The selected brand is unavailable.",
      400,
      "INVALID_PRODUCT_BRAND",
    );
  }
}

// =====================================================
// LIST PRODUCTS
// =====================================================

export async function listProducts(
  params: CatalogueProductsListParams = {},
): Promise<{
  products: CatalogueProducts[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  const context = await requireShopContext();
  const admin = createAdminClient();

  const page = safeInteger(params.page, 1, 1);

  const pageSize = safeInteger(
    params.pageSize,
    10,
    1,
    50,
  );

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = admin
    .from("catalogue_items")
    .select(PRODUCT_SELECT, { count: "exact" })
    .eq("shop_id", context.shopId)
    .eq("item_type", "PRODUCT")
    .order("name", { ascending: true })
    .range(from, to);

  if (params.search?.trim()) {
    const search = escapePostgrestSearch(params.search);

    if (search) {
      query = query.or(
        [
          `name.ilike.%${search}%`,
          `product_code.ilike.%${search}%`,
          `sku.ilike.%${search}%`,
          `barcode.ilike.%${search}%`,
          `manufacturer.ilike.%${search}%`,
          `model.ilike.%${search}%`,
        ].join(","),
      );
    }
  }

  if (params.status && params.status !== "ALL") {
    query = query.eq("status", params.status);
  }

  if (params.category_id !== undefined) {
    query = params.category_id
      ? query.eq("category_id", params.category_id)
      : query.is("category_id", null);
  }

  if (params.brand_id !== undefined) {
    query = params.brand_id
      ? query.eq("brand_id", params.brand_id)
      : query.is("brand_id", null);
  }

  const { data, count, error } = await query;

  if (error) handleDatabaseError(error);

  const total = count ?? 0;

  return {
    products: (data ?? []) as unknown as CatalogueProducts[],
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

// =====================================================
// GET PRODUCT WITH VARIANTS, ATTRIBUTES AND UNITS
// =====================================================

export async function getProductById(
  productId: string,
): Promise<CatalogueProductDetail> {
  const context = await requireShopContext();
  const admin = createAdminClient();

  const { data: product, error: productError } = await admin
    .from("catalogue_items")
    .select(PRODUCT_SELECT)
    .eq("shop_id", context.shopId)
    .eq("id", productId)
    .eq("item_type", "PRODUCT")
    .maybeSingle();

  if (productError) handleDatabaseError(productError);

  if (!product) {
    throw new ProductError(
      "Product not found.",
      404,
      "PRODUCT_NOT_FOUND",
    );
  }

  const [
    variantsResult,
    attributesResult,
    valuesResult,
    unitsResult,
  ] = await Promise.all([
    admin
      .from("catalogue_variants")
      .select(
        "id, shop_id, item_id, unit_id, variant_name, sku, barcode, cost_price, is_default, status",
      )
      .eq("shop_id", context.shopId)
      .eq("item_id", productId)
      .order("created_at", { ascending: true }),

    admin
      .from("catalogue_item_attributes")
      .select("id, attribute_name")
      .eq("shop_id", context.shopId)
      .eq("item_id", productId),

    admin
      .from("catalogue_variant_attribute_values")
      .select("variant_id, attribute_id, attribute_value")
      .eq("shop_id", context.shopId)
      .eq("item_id", productId),

    admin
      .from("catalogue_variant_units")
      .select(
        "id, variant_id, unit_id, conversion_factor, is_base, is_sellable, is_purchasable",
      )
      .eq("shop_id", context.shopId),
  ]);

  if (variantsResult.error) {
    handleDatabaseError(variantsResult.error);
  }

  if (attributesResult.error) {
    handleDatabaseError(attributesResult.error);
  }

  if (valuesResult.error) {
    handleDatabaseError(valuesResult.error);
  }

  if (unitsResult.error) {
    handleDatabaseError(unitsResult.error);
  }

  const variants = variantsResult.data ?? [];
  const attributes = attributesResult.data ?? [];
  const values = valuesResult.data ?? [];

  const variantIds = new Set(variants.map((variant) => variant.id));

  const variantUnits = (unitsResult.data ?? []).filter((unit) =>
    variantIds.has(unit.variant_id),
  );

  const unitIds = [
    ...new Set(variantUnits.map((unit) => unit.unit_id)),
  ];

  let measurementUnits: MeasurementUnit[] = [];

  if (unitIds.length > 0) {
    const { data, error } = await admin
      .from("measurement_units")
      .select(
        "id, shop_id, code, name, symbol, dimension, is_active",
      )
      .in("id", unitIds);

    if (error) handleDatabaseError(error);

    measurementUnits = (data ?? []) as MeasurementUnit[];
  }

  const unitMap = new Map(
    measurementUnits.map((unit) => [unit.id, unit]),
  );

  const attributeMap = new Map(
    attributes.map((attribute) => [
      attribute.id,
      attribute.attribute_name,
    ]),
  );

  const detailedVariants: ProductVariantDetail[] = variants.map(
    (variant) => {
      const variantAttributes = values
        .filter((value) => value.variant_id === variant.id)
        .map((value) => ({
          attribute_name:
            attributeMap.get(value.attribute_id) ?? "",
          attribute_value: value.attribute_value,
        }))
        .filter((attribute) => attribute.attribute_name !== "");

      const variantUnitMappings = variantUnits
        .filter((unit) => unit.variant_id === variant.id)
        .map((unit) => ({
          id: unit.id,
          unit_id: unit.unit_id,
          unit: unitMap.get(unit.unit_id) ?? null,
          conversion_factor: Number(unit.conversion_factor),
          is_base: unit.is_base,
          is_sellable: unit.is_sellable,
          is_purchasable: unit.is_purchasable,
        }));

      return {
        ...variant,
        attributes: variantAttributes,
        units: variantUnitMappings,
      };
    },
  );

  return {
    ...(product as unknown as CatalogueProducts),
    variants: detailedVariants,
  };
}

// =====================================================
// CREATE PRODUCT
// =====================================================

export async function createProduct(
  input: unknown,
): Promise<CatalogueProductDetail> {
  const context = await requireShopContext();

  const parsed = createCatalogueProductsSchema.safeParse(input);

  if (!parsed.success) {
    throw new ProductError(
      parsed.error.issues[0]?.message ??
        "Invalid product details.",
      400,
      "VALIDATION_ERROR",
    );
  }

  const { variants, ...product } = parsed.data;

  await validateActiveCategory(
    context.shopId,
    product.category_id,
  );

  await validateActiveBrand(
    context.shopId,
    product.brand_id,
  );

  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "save_catalogue_product_with_variants",
    {
      p_shop_id: context.shopId,
      p_product: product,
      p_variants: variants,
      p_product_id: null,
    },
  );

  if (error) handleRpcError(error);

  const result = data as unknown as RpcResult;

  if (!result?.product_id) {
    throw new ProductError(
      "Product was saved but its details could not be retrieved.",
      500,
      "PRODUCT_SAVE_RESULT_ERROR",
    );
  }

  return getProductById(result.product_id);
}

// =====================================================
// CONVERT EXISTING VARIANTS FOR RPC
// =====================================================

function toVariantSaveInput(
  variant: ProductVariantDetail,
): VariantSaveInput {
  const baseUnit = variant.units.find((unit) => unit.is_base);

  return {
    id: variant.id,
    variant_name: variant.variant_name,
    sku: variant.sku,
    barcode: variant.barcode,
    cost_price: variant.cost_price,
    unit_id: baseUnit?.unit_id ?? variant.unit_id,

    attributes: variant.attributes.map((attribute) => ({
      attribute_name: attribute.attribute_name,
      attribute_value: attribute.attribute_value,
    })),

    additional_units: variant.units
      .filter((unit) => !unit.is_base)
      .map((unit) => ({
        unit_id: unit.unit_id,
        conversion_factor: unit.conversion_factor,
        is_sellable: unit.is_sellable,
        is_purchasable: unit.is_purchasable,
      })),
  };
}

// =====================================================
// UPDATE PRODUCT
// =====================================================

export async function updateProduct(
  productId: string,
  input: unknown,
): Promise<CatalogueProductDetail> {
  const context = await requireShopContext();

  const parsed = updateCatalogueProductsSchema.safeParse(input);

  if (!parsed.success) {
    throw new ProductError(
      parsed.error.issues[0]?.message ??
        "Invalid product details.",
      400,
      "VALIDATION_ERROR",
    );
  }

  const updates = parsed.data;

  const existing = await getProductById(productId);

  if (updates.category_id !== undefined) {
    await validateActiveCategory(
      context.shopId,
      updates.category_id,
    );
  }

  if (updates.brand_id !== undefined) {
    await validateActiveBrand(
      context.shopId,
      updates.brand_id,
    );
  }

  // If variants were not submitted, preserve the existing
  // configuration rather than accidentally archiving variants.
  const variants: VariantSaveInput[] =
    updates.variants !== undefined
      ? updates.variants
      : existing.variants
          .filter((variant) => variant.status === "ACTIVE")
          .map(toVariantSaveInput);

  const productUpdates = { ...updates };
  delete productUpdates.variants;

  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "save_catalogue_product_with_variants",
    {
      p_shop_id: context.shopId,
      p_product: productUpdates,
      p_variants: variants,
      p_product_id: productId,
    },
  );

  if (error) handleRpcError(error);

  const result = data as unknown as RpcResult;

  if (!result?.product_id) {
    throw new ProductError(
      "Product update result could not be retrieved.",
      500,
      "PRODUCT_UPDATE_RESULT_ERROR",
    );
  }

  return getProductById(result.product_id);
}

// =====================================================
// UPDATE PRODUCT STATUS
// =====================================================

export async function updateProductStatus(
  productId: string,
  input: unknown,
): Promise<CatalogueProducts> {
  const context = await requireShopContext();

  const status =
    typeof input === "object" && input !== null
      ? (input as Record<string, unknown>).status
      : undefined;

  if (status !== "ACTIVE" && status !== "ARCHIVED") {
    throw new ProductError(
      "Invalid product status.",
      400,
      "VALIDATION_ERROR",
    );
  }

  const admin = createAdminClient();

  const { data: existing, error: existingError } = await admin
    .from("catalogue_items")
    .select("id, status")
    .eq("shop_id", context.shopId)
    .eq("id", productId)
    .eq("item_type", "PRODUCT")
    .maybeSingle();

  if (existingError) handleDatabaseError(existingError);

  if (!existing) {
    throw new ProductError(
      "Product not found.",
      404,
      "PRODUCT_NOT_FOUND",
    );
  }

  if (existing.status === status) {
    throw new ProductError(
      `Product is already ${status.toLowerCase()}.`,
      409,
      "PRODUCT_STATUS_UNCHANGED",
    );
  }

  const { data, error } = await admin
    .from("catalogue_items")
    .update({ status })
    .eq("shop_id", context.shopId)
    .eq("id", productId)
    .eq("item_type", "PRODUCT")
    .select(PRODUCT_SELECT)
    .single();

  if (error) handleDatabaseError(error);

  return data as unknown as CatalogueProducts;
}
