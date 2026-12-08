
"use client";

import { useCallback, useEffect, useState } from "react";

import type {
  CatalogueVariantPrice,
} from "@/lib/types/helper.type";

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code?: string;
    message: string;
  };
}

interface VariantPricesData {
  prices: CatalogueVariantPrice[];
}

interface SaveVariantPriceInput {
  price_list_id: string;
  selling_price: number;
}

function getApiErrorMessage<T>(
  result: ApiResponse<T>,
  fallback: string,
) {
  return (
    result.error?.message ??
    result.message ??
    fallback
  );
}

interface UseCatalogueVariantPricesOptions {
  variantId: string;
}

export function useCatalogueVariantPrices({
  variantId,
}: UseCatalogueVariantPricesOptions) {
  const [prices, setPrices] = useState<
    CatalogueVariantPrice[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  const fetchPrices = useCallback(
    async (signal: AbortSignal) => {
      if (!variantId) {
        setPrices([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/catalogue/variants/${encodeURIComponent(variantId)}/prices`,
          {
            method: "GET",
            cache: "no-store",
            signal,
          },
        );

        const result: ApiResponse<VariantPricesData> =
          await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            getApiErrorMessage(
              result,
              "Unable to load variant prices.",
            ),
          );
        }

        setPrices(result.data.prices);
      } catch (err) {
        if (signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load variant prices.",
        );
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [variantId],
  );

  useEffect(() => {
    const controller = new AbortController();

    void fetchPrices(controller.signal);

    return () => controller.abort();
  }, [fetchPrices, refreshKey]);

  const savePrice = useCallback(
    async (input: SaveVariantPriceInput) => {
      setSaving(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/catalogue/variants/${encodeURIComponent(variantId)}/prices`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(input),
          },
        );

        const result: ApiResponse<{
          price: CatalogueVariantPrice;
        }> = await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            getApiErrorMessage(
              result,
              "Unable to save variant price.",
            ),
          );
        }

        refresh();

        return result.data.price;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to save variant price.";

        setError(message);
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [variantId, refresh],
  );

  const deletePrice = useCallback(
    async (priceListId: string) => {
      setSaving(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          priceListId,
        });

        const response = await fetch(
          `/api/catalogue/variants/${encodeURIComponent(variantId)}/prices?${params.toString()}`,
          {
            method: "DELETE",
          },
        );

        const result: ApiResponse<{
          deleted: boolean;
        }> = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            getApiErrorMessage(
              result,
              "Unable to delete variant price.",
            ),
          );
        }

        refresh();
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to delete variant price.";

        setError(message);
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [variantId, refresh],
  );

  return {
    prices,
    loading,
    saving,
    error,
    refresh,
    savePrice,
    deletePrice,
  };
}
