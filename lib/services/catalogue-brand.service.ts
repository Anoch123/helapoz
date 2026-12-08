
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

import {
  createCatalogueBrandSchema,
  updateCatalogueBrandSchema,
  updateCatalogueBrandStatusSchema,
} from "@/lib/validations/catalogue-brand.schema";

import type {
  CatalogueBrand,
  CatalogueBrandListParams,
} from "@/lib/types/helper.type";

import { requireShopContext } from "./require-shop-context.service";

export class CatalogueBrandError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = "CatalogueBrandError";
  }
}

const BRAND_SELECT = `
  id,
  shop_id,
  name,
  description,
  status,
  created_at,
  updated_at
`;

function handleDatabaseError(error: {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
}): never {
  console.error("Catalogue brand database error:", {
    code: error.code,
    message: error.message,
    details: error.details,
    hint: error.hint,
  });

  if (error.code === "23505") {
    throw new CatalogueBrandError(
      "A brand with this name already exists.",
      409,
      "BRAND_ALREADY_EXISTS",
    );
  }

  if (error.code === "23503") {
    throw new CatalogueBrandError(
      "This brand is being used by another record.",
      409,
      "BRAND_IN_USE",
    );
  }

  throw new CatalogueBrandError(
    "Unable to complete the brand operation.",
    500,
    "BRAND_DATABASE_ERROR",
  );
}

// List brands
export async function listCatalogueBrands(
  params: CatalogueBrandListParams & { page?: number; pageSize?: number } = {},
): Promise<{
  brands: CatalogueBrand[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  const context = await requireShopContext();
  const admin = createAdminClient();

  const safePage = Math.max(1, Math.floor(params.page ?? 1));
  const safePageSize = Math.min(
    50,
    Math.max(1, Math.floor(params.pageSize ?? 10)),
  );

  const from = (safePage - 1) * safePageSize;
  const to = from + safePageSize - 1;

  let query = admin
    .from("catalogue_brands")
    .select(BRAND_SELECT, { count: "exact" })
    .eq("shop_id", context.shopId)
    .order("name", { ascending: true })
    .range(from, to);

  if (params.search?.trim()) {
    query = query.ilike("name", `%${params.search.trim()}%`);
  }

  if (params.status && params.status !== "ALL") {
    query = query.eq("status", params.status);
  }

  const { data, count, error } = await query;

  if (error) handleDatabaseError(error);

  return {
    brands: (data ?? []) as unknown as CatalogueBrand[],
    total: count ?? 0,
    page: safePage,
    pageSize: safePageSize,
    totalPages: Math.ceil((count ?? 0) / safePageSize),
  };
}

// Get brand by ID
export async function getCatalogueBrandById(
  brandId: string,
): Promise<CatalogueBrand> {
  const context = await requireShopContext();
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("catalogue_brands")
    .select(BRAND_SELECT)
    .eq("shop_id", context.shopId)
    .eq("id", brandId)
    .maybeSingle();

  if (error) handleDatabaseError(error);

  if (!data) {
    throw new CatalogueBrandError(
      "Brand not found.",
      404,
      "BRAND_NOT_FOUND",
    );
  }

  return data as unknown as CatalogueBrand;
}

// Create brand
export async function createCatalogueBrand(
  input: unknown,
): Promise<CatalogueBrand> {
  const context = await requireShopContext();

  const parsed = createCatalogueBrandSchema.safeParse(input);

  if (!parsed.success) {
    throw new CatalogueBrandError(
      parsed.error.issues[0]?.message ?? "Invalid brand data.",
      400,
      "VALIDATION_ERROR",
    );
  }

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("catalogue_brands")
    .insert({
      shop_id: context.shopId,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
    })
    .select(BRAND_SELECT)
    .single();

  if (error) handleDatabaseError(error);

  return data as unknown as CatalogueBrand;
}

// Update brand
export async function updateCatalogueBrand(
  brandId: string,
  input: unknown,
): Promise<CatalogueBrand> {
  const context = await requireShopContext();

  const parsed = updateCatalogueBrandSchema.safeParse(input);

  if (!parsed.success) {
    throw new CatalogueBrandError(
      parsed.error.issues[0]?.message ?? "Invalid brand data.",
      400,
      "VALIDATION_ERROR",
    );
  }

  const admin = createAdminClient();

  const { data: existing, error: existingError } = await admin
    .from("catalogue_brands")
    .select("id")
    .eq("shop_id", context.shopId)
    .eq("id", brandId)
    .maybeSingle();

  if (existingError) handleDatabaseError(existingError);

  if (!existing) {
    throw new CatalogueBrandError(
      "Brand not found.",
      404,
      "BRAND_NOT_FOUND",
    );
  }

  const { data, error } = await admin
    .from("catalogue_brands")
    .update(parsed.data)
    .eq("shop_id", context.shopId)
    .eq("id", brandId)
    .select(BRAND_SELECT)
    .single();

  if (error) handleDatabaseError(error);

  return data as unknown as CatalogueBrand;
}

// Prevent archiving brands assigned to catalogue items
async function validateBrandCanBeArchived(
  shopId: string,
  brandId: string,
): Promise<void> {
  const admin = createAdminClient();

  const { count: itemCount, error: itemError } = await admin
    .from("catalogue_items")
    .select("id", { count: "exact", head: true })
    .eq("shop_id", shopId)
    .eq("brand_id", brandId);

  if (itemError) handleDatabaseError(itemError);

  if ((itemCount ?? 0) > 0) {
    throw new CatalogueBrandError(
      "This brand is assigned to catalogue items. Reassign those items before archiving it.",
      409,
      "BRAND_IN_USE",
    );
  }
}

// Update brand status
export async function updateCatalogueBrandStatus(
  brandId: string,
  input: unknown,
): Promise<CatalogueBrand> {
  const context = await requireShopContext();

  const parsed = updateCatalogueBrandStatusSchema.safeParse(input);

  if (!parsed.success) {
    throw new CatalogueBrandError(
      parsed.error.issues[0]?.message ?? "Invalid brand status.",
      400,
      "VALIDATION_ERROR",
    );
  }

  const admin = createAdminClient();

  const { data: existing, error: existingError } = await admin
    .from("catalogue_brands")
    .select("id, status")
    .eq("shop_id", context.shopId)
    .eq("id", brandId)
    .maybeSingle();

  if (existingError) handleDatabaseError(existingError);

  if (!existing) {
    throw new CatalogueBrandError(
      "Brand not found.",
      404,
      "BRAND_NOT_FOUND",
    );
  }

  const nextStatus = parsed.data.status;

  if (existing.status === nextStatus) {
    throw new CatalogueBrandError(
      `Brand is already ${nextStatus.toLowerCase()}.`,
      409,
      "BRAND_STATUS_UNCHANGED",
    );
  }

  if (
    nextStatus === "ARCHIVED" &&
    existing.status === "ACTIVE"
  ) {
    await validateBrandCanBeArchived(
      context.shopId,
      brandId,
    );
  }

  const { data, error } = await admin
    .from("catalogue_brands")
    .update({ status: nextStatus })
    .eq("shop_id", context.shopId)
    .eq("id", brandId)
    .select(BRAND_SELECT)
    .single();

  if (error) handleDatabaseError(error);

  return data as unknown as CatalogueBrand;
}
