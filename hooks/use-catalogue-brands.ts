"use client";

import { useCallback, useEffect, useState } from "react";

import type {
  ApiResponse,
  BrandListData,
  BrandResponseData,
  CatalogueBrand,
  CatalogueBrandStatus,
  CreateCatalogueBrandInput,
  UpdateCatalogueBrandInput,
  UpdateCatalogueBrandStatusInput,
  UseCatalogueBrandsOptions,
} from "@/lib/types/helper.type";
import { getErrorMessage } from "@/lib/utils/helper-functions";
import { toast } from "sonner";

export function useCatalogueBrands(options: UseCatalogueBrandsOptions = {}) {
  const [brands, setBrands] = useState<CatalogueBrand[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  const fetchBrands = useCallback(
    async (signal: AbortSignal) => {
      try {
        const params = new URLSearchParams();

        if (options.search?.trim()) {
          params.set("search", options.search.trim());
        }

        if (options.status && options.status !== "ALL") {
          params.set("status", options.status);
        }

        const query = params.toString();

        const response = await fetch(
          `/api/catalogue/brands${query ? `?${query}` : ""}`,
          {
            method: "GET",
            cache: "no-store",
            signal,
          },
        );

        const result: ApiResponse<BrandListData> = await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(result.error?.message ?? "Unable to load brands.");
        }

        setBrands(result.data.brands);
        setTotal(result.data.total);
        setError(null);
      } catch (err) {
        if (signal.aborted) return;

        const message =
          err instanceof Error
            ? err.message
            : "Unable to load brands.";

        setError(message);
        toast.error(message);
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [options.search, options.status],
  );

  useEffect(() => {
    const controller = new AbortController();

    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchBrands(controller.signal);

    return () => controller.abort();
  }, [fetchBrands, refreshKey]);

  const createBrand = useCallback(
    async (input: CreateCatalogueBrandInput) => {
      const response = await fetch("/api/catalogue/brands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      const result: ApiResponse<BrandResponseData> = await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(result.error?.message ?? "Unable to create brand.");
      }

      refresh();

      toast.success("Brand created successfully.");

      return result.data.brand;
    },
    [refresh],
  );

  const updateBrand = useCallback(
    async (id: string, input: UpdateCatalogueBrandInput) => {
      const response = await fetch(
        `/api/catalogue/brands/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        },
      );

      const result: ApiResponse<BrandResponseData> = await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(result.error?.message ?? "Unable to update brand.");
      }

      refresh();

      toast.success("Brand updated successfully.");

      return result.data.brand;
    },
    [refresh],
  );

  const updateBrandStatus = useCallback(
    async (id: string, input: UpdateCatalogueBrandStatusInput) => {
      const response = await fetch(
        `/api/catalogue/brands/${encodeURIComponent(id)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        },
      );

      const result: ApiResponse<BrandResponseData> = await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.error?.message ?? "Unable to update brand status.",
        );
      }

      refresh();

      toast.success("Brand status updated successfully.");

      return result.data.brand;
    },
    [refresh],
  );

  return {
    brands,
    total,
    loading,
    error,
    refresh,
    createBrand,
    updateBrand,
    updateBrandStatus,
  };
}
