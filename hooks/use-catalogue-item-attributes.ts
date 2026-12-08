
"use client";

import { useCallback, useEffect, useState } from "react";

import type {
  CatalogueItemAttribute,
  CreateCatalogueItemAttributeInput,
  UpdateCatalogueItemAttributeInput,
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

interface AttributeListData {
  attributes: CatalogueItemAttribute[];
}

interface AttributeResponseData {
  attribute: CatalogueItemAttribute;
}

interface UseCatalogueItemAttributesOptions {
  itemId: string;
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

export function useCatalogueItemAttributes({
  itemId,
}: UseCatalogueItemAttributesOptions) {
  const [attributes, setAttributes] = useState<
    CatalogueItemAttribute[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  const fetchAttributes = useCallback(
    async (signal: AbortSignal) => {
      if (!itemId) {
        setAttributes([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/catalogue/items/${encodeURIComponent(itemId)}/attributes`,
          {
            method: "GET",
            cache: "no-store",
            signal,
          },
        );

        const result: ApiResponse<AttributeListData> =
          await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            getApiErrorMessage(
              result,
              "Unable to load item attributes.",
            ),
          );
        }

        setAttributes(result.data.attributes);
      } catch (err) {
        if (signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load item attributes.",
        );
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [itemId],
  );

  useEffect(() => {
    const controller = new AbortController();

    void fetchAttributes(controller.signal);

    return () => controller.abort();
  }, [fetchAttributes, refreshKey]);

  const createAttribute = useCallback(
    async (input: CreateCatalogueItemAttributeInput) => {
      const response = await fetch(
        `/api/catalogue/items/${encodeURIComponent(itemId)}/attributes`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(input),
        },
      );

      const result: ApiResponse<AttributeResponseData> =
        await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          getApiErrorMessage(
            result,
            "Unable to create item attribute.",
          ),
        );
      }

      refresh();

      return result.data.attribute;
    },
    [itemId, refresh],
  );

  const updateAttribute = useCallback(
    async (
      attributeId: string,
      input: UpdateCatalogueItemAttributeInput,
    ) => {
      const response = await fetch(
        `/api/catalogue/items/${encodeURIComponent(itemId)}/attributes/${encodeURIComponent(attributeId)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(input),
        },
      );

      const result: ApiResponse<AttributeResponseData> =
        await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          getApiErrorMessage(
            result,
            "Unable to update item attribute.",
          ),
        );
      }

      refresh();

      return result.data.attribute;
    },
    [itemId, refresh],
  );

  return {
    attributes,
    loading,
    error,
    refresh,
    createAttribute,
    updateAttribute,
  };
}
