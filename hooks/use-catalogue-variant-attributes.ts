
"use client";

import { useCallback, useEffect, useState } from "react";

import type {
  CatalogueVariantAttributeValue,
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

interface AttributeValuesData {
  values: CatalogueVariantAttributeValue[];
}

interface SaveAttributeValuesInput {
  values: {
    attribute_id: string;
    attribute_value: string;
  }[];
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

interface UseCatalogueVariantAttributesOptions {
  variantId: string;
}

export function useCatalogueVariantAttributes({
  variantId,
}: UseCatalogueVariantAttributesOptions) {
  const [values, setValues] = useState<
    CatalogueVariantAttributeValue[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  const fetchValues = useCallback(
    async (signal: AbortSignal) => {
      if (!variantId) {
        setValues([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/catalogue/variants/${encodeURIComponent(variantId)}/attributes`,
          {
            method: "GET",
            cache: "no-store",
            signal,
          },
        );

        const result: ApiResponse<AttributeValuesData> =
          await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            getApiErrorMessage(
              result,
              "Unable to load variant attribute values.",
            ),
          );
        }

        setValues(result.data.values);
      } catch (err) {
        if (signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load variant attribute values.",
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

    void fetchValues(controller.signal);

    return () => controller.abort();
  }, [fetchValues, refreshKey]);

  const saveValues = useCallback(
    async (input: SaveAttributeValuesInput) => {
      setSaving(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/catalogue/variants/${encodeURIComponent(variantId)}/attributes`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(input),
          },
        );

        const result: ApiResponse<AttributeValuesData> =
          await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            getApiErrorMessage(
              result,
              "Unable to save variant attribute values.",
            ),
          );
        }

        setValues(result.data.values);

        return result.data.values;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to save variant attribute values.";

        setError(message);
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [variantId],
  );

  return {
    values,
    loading,
    saving,
    error,
    refresh,
    saveValues,
  };
}
