import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

import {
  createCatalogueCategorySchema,
  updateCatalogueCategorySchema,
  updateCatalogueCategoryStatusSchema,
} from "@/lib/validations/catalogue-category.schema";

import type {
  CatalogueCategory,
  CatalogueCategoryListParams,
} from "@/lib/types/helper.type";
import { requireShopContext } from "./require-shop-context.service";

export class CatalogueCategoryError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = "CatalogueCategoryError";
  }
}

const CATEGORY_SELECT = `
  id,
  shop_id,
  parent_id,
  name,
  description,
  image_path,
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
  console.error("Catalogue category database error:", {
    code: error.code,
    message: error.message,
    details: error.details,
    hint: error.hint,
  });

  if (error.code === "23505") {
    throw new CatalogueCategoryError(
      "A category with this name already exists under the selected parent.",
      409,
      "CATEGORY_ALREADY_EXISTS",
    );
  }

  if (error.code === "23503") {
    throw new CatalogueCategoryError(
      "This category is being used by another record or its parent is unavailable.",
      409,
      "CATEGORY_IN_USE",
    );
  }

  throw new CatalogueCategoryError(
    "Unable to complete the category operation.",
    500,
    "CATEGORY_DATABASE_ERROR",
  );
}

async function validateParentCategory(
  shopId: string,
  parentId: string | null | undefined,
  currentCategoryId?: string,
): Promise<void> {
  if (!parentId) return;

  if (currentCategoryId && parentId === currentCategoryId) {
    throw new CatalogueCategoryError(
      "A category cannot be its own parent.",
      400,
      "INVALID_CATEGORY_PARENT",
    );
  }

  const admin = createAdminClient();

  const { data: parent, error } = await admin
    .from("catalogue_categories")
    .select("id, parent_id, status")
    .eq("shop_id", shopId)
    .eq("id", parentId)
    .maybeSingle();

  if (error) {
    handleDatabaseError(error);
  }

  if (!parent || parent.status !== "ACTIVE") {
    throw new CatalogueCategoryError(
      "The selected parent category is unavailable.",
      400,
      "INVALID_CATEGORY_PARENT",
    );
  }

  // Prevent circular hierarchy when changing a category's parent.
  if (!currentCategoryId) return;

  let ancestorId: string | null = parent.id;
  const visited = new Set<string>();

  while (ancestorId) {
    if (ancestorId === currentCategoryId) {
      throw new CatalogueCategoryError(
        "This change would create a circular category hierarchy.",
        400,
        "CATEGORY_HIERARCHY_CYCLE",
      );
    }

    if (visited.has(ancestorId)) {
      throw new CatalogueCategoryError(
        "The existing category hierarchy is invalid.",
        409,
        "INVALID_CATEGORY_HIERARCHY",
      );
    }

    visited.add(ancestorId);

    const { data: ancestor, error: ancestorError } = await admin
      .from("catalogue_categories")
      .select("parent_id")
      .eq("shop_id", shopId)
      .eq("id", ancestorId)
      .maybeSingle();

    if (ancestorError) {
      handleDatabaseError(ancestorError);
    }

    ancestorId = ancestor?.parent_id ?? null;
  }
}

export async function listCatalogueCategories(
  params: CatalogueCategoryListParams & { page?: number; pageSize?: number } = {},
): Promise<{
  categories: CatalogueCategory[];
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
    .from("catalogue_categories")
    .select(CATEGORY_SELECT, { count: "exact" })
    .eq("shop_id", context.shopId)
    .order("name", { ascending: true })
    .range(from, to);

  if (params.search?.trim()) {
    query = query.ilike("name", `%${params.search.trim()}%`);
  }

  if (params.status && params.status !== "ALL") {
    query = query.eq("status", params.status);
  }

  if (params.parent_id !== undefined) {
    query =
      params.parent_id === null
        ? query.is("parent_id", null)
        : query.eq("parent_id", params.parent_id);
  }

  const { data, count, error } = await query;

  if (error) handleDatabaseError(error);

  return {
    categories: (data ?? []) as unknown as CatalogueCategory[],
    total: count ?? 0,
    page: safePage,
    pageSize: safePageSize,
    totalPages: Math.ceil((count ?? 0) / safePageSize),
  };
}

export async function getCatalogueCategoryById(
  categoryId: string,
): Promise<CatalogueCategory> {
  const context = await requireShopContext();
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("catalogue_categories")
    .select(CATEGORY_SELECT)
    .eq("shop_id", context.shopId)
    .eq("id", categoryId)
    .maybeSingle();

  if (error) handleDatabaseError(error);

  if (!data) {
    throw new CatalogueCategoryError(
      "Category not found.",
      404,
      "CATEGORY_NOT_FOUND",
    );
  }

  return data as unknown as CatalogueCategory;
}

export async function createCatalogueCategory(
  input: unknown,
): Promise<CatalogueCategory> {
  const context = await requireShopContext();

  const parsed = createCatalogueCategorySchema.safeParse(input);

  if (!parsed.success) {
    throw new CatalogueCategoryError(
      parsed.error.issues[0]?.message ?? "Invalid category data.",
      400,
      "VALIDATION_ERROR",
    );
  }

  await validateParentCategory(context.shopId, parsed.data.parent_id);

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("catalogue_categories")
    .insert({
      shop_id: context.shopId,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      parent_id: parsed.data.parent_id ?? null,
      image_path: parsed.data.image_path ?? null,
    })
    .select(CATEGORY_SELECT)
    .single();

  if (error) handleDatabaseError(error);

  return data as unknown as CatalogueCategory;
}

export async function updateCatalogueCategory(
  categoryId: string,
  input: unknown
): Promise<CatalogueCategory> {
  const context = await requireShopContext();

  const parsed = updateCatalogueCategorySchema.safeParse(input);

  if (!parsed.success) {
    throw new CatalogueCategoryError(
      parsed.error.issues[0]?.message ?? "Invalid category data.",
      400,
      "VALIDATION_ERROR"
    );
  }

  const admin = createAdminClient();

  const { data: existing, error: existingError } = await admin
    .from("catalogue_categories")
    .select("id")
    .eq("shop_id", context.shopId)
    .eq("id", categoryId)
    .maybeSingle();

  if (existingError) handleDatabaseError(existingError);

  if (!existing) {
    throw new CatalogueCategoryError(
      "Category not found.",
      404,
      "CATEGORY_NOT_FOUND"
    );
  }

  if (parsed.data.parent_id !== undefined) {
    await validateParentCategory(
      context.shopId,
      parsed.data.parent_id,
      categoryId
    );
  }

  const { data, error } = await admin
    .from("catalogue_categories")
    .update(parsed.data)
    .eq("shop_id", context.shopId)
    .eq("id", categoryId)
    .select(CATEGORY_SELECT)
    .single();

  if (error) handleDatabaseError(error);

  return data as unknown as CatalogueCategory;
}

async function validateCategoryCanBeArchived(
  shopId: string,
  categoryId: string
): Promise<void> {
  const admin = createAdminClient();

  const { count: childCount, error: childError } = await admin
    .from("catalogue_categories")
    .select("id", { count: "exact", head: true })
    .eq("shop_id", shopId)
    .eq("parent_id", categoryId)
    .eq("status", "ACTIVE");

  if (childError) handleDatabaseError(childError);

  if ((childCount ?? 0) > 0) {
    throw new CatalogueCategoryError(
      "Archive or reassign active subcategories before archiving this category.",
      409,
      "CATEGORY_HAS_ACTIVE_CHILDREN"
    );
  }

  const { count: itemCount, error: itemError } = await admin
    .from("catalogue_items")
    .select("id", { count: "exact", head: true })
    .eq("shop_id", shopId)
    .eq("category_id", categoryId);

  if (itemError) handleDatabaseError(itemError);

  if ((itemCount ?? 0) > 0) {
    throw new CatalogueCategoryError(
      "This category is assigned to catalogue items. Reassign those items before archiving it.",
      409,
      "CATEGORY_IN_USE"
    );
  }
}

export async function updateCatalogueCategoryStatus(
  categoryId: string,
  input: unknown
): Promise<CatalogueCategory> {
  const context = await requireShopContext();

  const parsed = updateCatalogueCategoryStatusSchema.safeParse(input);

  if (!parsed.success) {
    throw new CatalogueCategoryError(
      parsed.error.issues[0]?.message ?? "Invalid category status.",
      400,
      "VALIDATION_ERROR"
    );
  }

  const admin = createAdminClient();

  const { data: existing, error: existingError } = await admin
    .from("catalogue_categories")
    .select("id, status")
    .eq("shop_id", context.shopId)
    .eq("id", categoryId)
    .maybeSingle();

  if (existingError) handleDatabaseError(existingError);

  if (!existing) {
    throw new CatalogueCategoryError(
      "Category not found.",
      404,
      "CATEGORY_NOT_FOUND"
    );
  }

  const nextStatus = parsed.data.status;

  if (existing.status === nextStatus) {
    throw new CatalogueCategoryError(
      `Category is already ${nextStatus.toLowerCase()}.`,
      409,
      "CATEGORY_STATUS_UNCHANGED"
    );
  }

  if (
    nextStatus === "ARCHIVED" &&
    existing.status === "ACTIVE"
  ) {
    await validateCategoryCanBeArchived(
      context.shopId,
      categoryId
    );
  }

  const { data, error } = await admin
    .from("catalogue_categories")
    .update({ status: nextStatus })
    .eq("shop_id", context.shopId)
    .eq("id", categoryId)
    .select(CATEGORY_SELECT)
    .single();

  if (error) handleDatabaseError(error);

  return data as unknown as CatalogueCategory;
}
