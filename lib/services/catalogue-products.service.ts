
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

import {
  createCatalogueProductsSchema,
  updateCatalogueProductsSchema,
} from "@/lib/validations/catalogue-products.schema";

import type {
  CatalogueProducts,
  CatalogueProductsListParams,
  UpdateCatalogueProductsStatusInput,
} from "@/lib/types/helper.type";

import { requireShopContext } from "./require-shop-context.service";

type DatabaseError = {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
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
      "A selected category or brand is unavailable.",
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

  // Search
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

  // Status
  if (params.status && params.status !== "ALL") {
    query = query.eq("status", params.status);
  }

  // Category
  if (params.category_id !== undefined) {
    query = params.category_id
      ? query.eq("category_id", params.category_id)
      : query.is("category_id", null);
  }

  // Brand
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
// GET PRODUCT
// =====================================================

export async function getProductById(
  productId: string,
): Promise<CatalogueProducts> {
  const context = await requireShopContext();
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("catalogue_items")
    .select(PRODUCT_SELECT)
    .eq("shop_id", context.shopId)
    .eq("id", productId)
    .eq("item_type", "PRODUCT")
    .maybeSingle();

  if (error) handleDatabaseError(error);

  if (!data) {
    throw new ProductError(
      "Product not found.",
      404,
      "PRODUCT_NOT_FOUND",
    );
  }

  return data as unknown as CatalogueProducts;
}

// =====================================================
// CREATE PRODUCT
// =====================================================

export async function createProduct(
  input: unknown,
): Promise<CatalogueProducts> {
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

  const product = parsed.data;

  await validateActiveCategory(
    context.shopId,
    product.category_id,
  );

  await validateActiveBrand(
    context.shopId,
    product.brand_id,
  );

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("catalogue_items")
    .insert({
      shop_id: context.shopId,

      // Internal compatibility with the existing database.
      item_type: "PRODUCT",
      is_sellable: true,
      is_purchasable: true,
      track_inventory: true,

      name: product.name,
      description: product.description ?? null,

      category_id: product.category_id ?? null,
      brand_id: product.brand_id ?? null,

      product_code: product.product_code ?? null,
      sku: product.sku ?? null,
      barcode: product.barcode ?? null,
      manufacturer: product.manufacturer ?? null,
      model: product.model ?? null,

      purchase_price: product.purchase_price ?? null,
      selling_price: product.selling_price ?? null,
      wholesale_price: product.wholesale_price ?? null,

      discount_type: product.discount_type ?? null,
      discount_value: product.discount_value ?? null,

      tax_rate: product.tax_rate ?? null,
      tax_inclusive: product.tax_inclusive ?? false,

      specifications: product.specifications ?? {},
      weight: product.weight ?? null,
      dimensions: product.dimensions ?? {},

      warranty_period: product.warranty_period ?? null,
      expiry_date: product.expiry_date ?? null,
      notes: product.notes ?? null,
    })
    .select(PRODUCT_SELECT)
    .single();

  if (error) handleDatabaseError(error);

  return data as unknown as CatalogueProducts;
}

// =====================================================
// UPDATE PRODUCT
// =====================================================

export async function updateProduct(
  productId: string,
  input: unknown,
): Promise<CatalogueProducts> {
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

  const admin = createAdminClient();

  // Verify product belongs to the current shop.
  const { data: existing, error: existingError } = await admin
    .from("catalogue_items")
    .select("id")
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

  const updates = parsed.data;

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

  const { data, error } = await admin
    .from("catalogue_items")
    .update(updates)
    .eq("shop_id", context.shopId)
    .eq("id", productId)
    .eq("item_type", "PRODUCT")
    .select(PRODUCT_SELECT)
    .single();

  if (error) handleDatabaseError(error);

  return data as unknown as CatalogueProducts;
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
