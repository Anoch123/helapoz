"use client";

import { useCallback, useEffect, useState } from "react";

import type {
  ApiResponse,
  CatalogueProducts,
  CreateCatalogueProductsInput,
  ProductListData,
  ProductResponseData,
  UpdateCatalogueProductsInput,
  UpdateCatalogueProductsStatusInput,
  UseProductsOptions,
} from "@/lib/types/helper.type";

export function useProducts(options: UseProductsOptions = {}) {
  const [products, setProducts] = useState<CatalogueProducts[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  const fetchProducts = useCallback(
    async (signal: AbortSignal) => {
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

        if (options.category_id) {
          params.set("category_id", options.category_id);
        }

        if (options.brand_id) {
          params.set("brand_id", options.brand_id);
        }

        if (options.page) {
          params.set("page", String(options.page));
        }

        if (options.pageSize) {
          params.set("pageSize", String(options.pageSize));
        }

        const query = params.toString();

        const response = await fetch(
          `/api/catalogue/products${query ? `?${query}` : ""}`,
          {
            method: "GET",
            cache: "no-store",
            signal,
          },
        );

        const result: ApiResponse<ProductListData> = await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
          result.message ??
            result.error?.message ??
            "Unable to load products.",
        );
        }

        setProducts(result.data.products);
        setTotal(result.data.total);
        setPage(result.data.page);
        setPageSize(result.data.pageSize);
        setTotalPages(result.data.totalPages);
      } catch (err) {
        if (signal.aborted) return;

        setError(
          err instanceof Error ? err.message : "Unable to load products.",
        );
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [
      options.search,
      options.status,
      options.category_id,
      options.brand_id,
      options.page,
      options.pageSize,
    ],
  );

  useEffect(() => {
    const controller = new AbortController();

    void fetchProducts(controller.signal);

    return () => controller.abort();
  }, [fetchProducts, refreshKey]);

  const createProduct = useCallback(
    async (input: CreateCatalogueProductsInput) => {
      const response = await fetch("/api/catalogue/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
      });

      const result: ApiResponse<ProductResponseData> = await response.json();

      if (!response.ok || !result.success || !result.data?.product) {
        throw new Error(
          result.message ??
            result.error?.message ??
            "Unable to create products.",
        );
      }

      refresh();

      return result.data.product;
    },
    [refresh],
  );

  const updateProduct = useCallback(
    async (id: string, input: UpdateCatalogueProductsInput) => {
      const response = await fetch(
        `/api/catalogue/products/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(input),
        },
      );

      const result: ApiResponse<ProductResponseData> = await response.json();

      if (!response.ok || !result.success || !result.data?.product) {
        throw new Error(
          result.message ??
            result.error?.message ??
            "Unable to update products.",
        );
      }

      refresh();

      return result.data.product;
    },
    [refresh],
  );

  const updateProductStatus = useCallback(
    async (id: string, input: UpdateCatalogueProductsStatusInput) => {
      const response = await fetch(
        `/api/catalogue/products/${encodeURIComponent(id)}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(input),
        },
      );

      const result: ApiResponse<ProductResponseData> = await response.json();

      if (!response.ok || !result.success || !result.data?.product) {
        throw new Error(
          result.message ??
            result.error?.message ??
            "Unable to update product status.",
        );
      }

      refresh();

      return result.data.product;
    },
    [refresh],
  );

  const getProductById = useCallback(async (id: string) => {
    const response = await fetch(
      `/api/catalogue/products/${encodeURIComponent(id)}`,
      {
        method: "GET",
        cache: "no-store",
      },
    );

    const result: ApiResponse<ProductResponseData> = await response.json();

    if (!response.ok || !result.success || !result.data?.product) {
      throw new Error(
          result.message ??
            result.error?.message ??
            "Unable to load product details.",
        );
    }

    return result.data.product;
  }, []);

  return {
    products,
    total,
    page,
    pageSize,
    totalPages,
    loading,
    error,
    refresh,
    getProductById,
    createProduct,
    updateProduct,
    updateProductStatus,
  };
}
