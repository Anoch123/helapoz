"use client";

import { useCallback, useEffect, useState } from "react";

import type {
  CatalogueCategory,
  CreateCatalogueCategoryInput,
  UpdateCatalogueCategoryInput,
  UpdateCatalogueCategoryStatusInput,
  CatalogueCategoryStatus,
} from "@/lib/types/helper.type";

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  code?: string;
  error?: {
    code: string;
    message: string;
  };
}

interface CategoryListData {
  categories: CatalogueCategory[];
  total: number;
}

interface CategoryResponseData {
  category: CatalogueCategory;
}

interface UseCatalogueCategoriesOptions {
  search?: string;
  status?: CatalogueCategoryStatus | "ALL";
  parentId?: string | null;
}

export function useCatalogueCategories(
  options: UseCatalogueCategoriesOptions = {}
) {
  const [categories, setCategories] = useState<CatalogueCategory[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  const fetchCategories = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();

      if (options.search?.trim()) {
        params.set("search", options.search.trim());
      }

      if (options.status && options.status !== "ALL") {
        params.set("status", options.status);
      }

      if (options.parentId !== undefined) {
        params.set("parent_id", options.parentId ?? "");
      }

      const query = params.toString();

      const response = await fetch(
        `/api/catalogue/categories${query ? `?${query}` : ""}`,
        {
          method: "GET",
          cache: "no-store",
          signal,
        }
      );

      const result: ApiResponse<CategoryListData> =
        await response.json();

      if (signal.aborted) return;

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.message ??
          result.error?.message ?? "Unable to load categories."
        );
      }

      setCategories(result.data.categories);
      setTotal(result.data.total);
    } catch (err) {
      if (signal.aborted) return;

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load categories."
      );
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  }, [options.search, options.status, options.parentId]);

  useEffect(() => {
    const controller = new AbortController();

    void fetchCategories(controller.signal);

    return () => controller.abort();
  }, [fetchCategories, refreshKey]);

  const createCategory = useCallback(
    async (input: CreateCatalogueCategoryInput) => {
      const response = await fetch("/api/catalogue/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      const result: ApiResponse<CategoryResponseData> =
        await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.message ??
          result.error?.message ?? "Unable to create category."
        );
      }

      refresh();

      return result.data.category;
    },
    [refresh]
  );

  // Update category details only
  const updateCategory = useCallback(
    async (
      id: string,
      input: UpdateCatalogueCategoryInput
    ) => {
      const response = await fetch(
        `/api/catalogue/categories/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        }
      );

      const result: ApiResponse<CategoryResponseData> =
        await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.message ??
          result.error?.message ??
          "Unable to update category."
        );
      }

      refresh();

      return result.data.category;
    },
    [refresh]
  );

  // Update category status only
  const updateCategoryStatus = useCallback(
    async (
      id: string,
      input: UpdateCatalogueCategoryStatusInput
    ) => {
      const response = await fetch(
        `/api/catalogue/categories/${encodeURIComponent(id)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        }
      );

      const result: ApiResponse<CategoryResponseData> =
        await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.message ??
          result.error?.message ?? "Unable to update category status."
        );
      }

      refresh();

      return result.data.category;
    },
    [refresh]
  );

  return {
    categories,
    total,
    loading,
    error,
    refresh,
    createCategory,
    updateCategory,
    updateCategoryStatus,
  };
}
