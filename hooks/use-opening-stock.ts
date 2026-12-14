
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

export type OpeningStockUnit = {
  id: string;
  name: string;
  symbol: string;
  conversionFactor: string;
  isBase: boolean;
};

export type OpeningStockVariant = {
  id: string;
  itemId: string;
  itemName: string;
  variantName: string;
  sku: string | null;
  baseUnitId: string;
  units: OpeningStockUnit[];
  hasBaseUnit: boolean;
  canSetOpeningStock: boolean;
  openingStockUnavailableReason: string | null;
};

export type OpeningStockLocation = {
  id: string;
  name: string;
  location_code: string;
};

type OpeningStockOptions = {
  location: OpeningStockLocation;
  variants: OpeningStockVariant[];
};

type CreateOpeningStockInput = {
  variantId: string;
  unitId: string;
  quantity: string;
  notes?: string;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
};

export function useOpeningStock() {
  const [options, setOptions] =
    useState<OpeningStockOptions | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] =
    useState<string | null>(null);

  const submittingRef = useRef(false);

  const loadOptions = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(
        "/api/inventory/opening-stock",
        {
          method: "GET",
          cache: "no-store",
        },
      );

      const result: ApiResponse<OpeningStockOptions> =
        await response.json();

      if (
        !response.ok ||
        !result.success ||
        !result.data
      ) {
        throw new Error(
          result.message ??
            result.error?.message ??
            "Unable to load opening stock options.",
        );
      }

      setOptions(result.data);

      return {
        success: true as const,
      };
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to load opening stock options.";

      setError(message);

      return {
        success: false as const,
        error: message,
      };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createOpeningStock = useCallback(
    async (input: CreateOpeningStockInput) => {
      if (submittingRef.current) {
        return {
          success: false,
          error: "An opening stock submission is already in progress.",
        };
      }

      submittingRef.current = true;
      setIsSubmitting(true);
      setError(null);
      setSuccessMessage(null);

      try {
        const response = await fetch(
          "/api/inventory/opening-stock",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              ...input,
              idempotencyKey: crypto.randomUUID(),
            }),
          },
        );

        const result: ApiResponse<unknown> =
          await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message ??
              result.error?.message ??
              "Unable to record opening stock.",
          );
        }

        setSuccessMessage(
          result.message ??
            "Opening stock recorded successfully.",
        );

        // The stock operation has succeeded.
        // A refresh failure must not change that result.
        const refreshResult = await loadOptions();

        if (!refreshResult.success) {
          setError(
            "Opening stock was recorded, but the product list could not be refreshed. Please refresh the page.",
          );
        }

        return {
          success: true,
          data: result.data,
          refreshSuccess: refreshResult.success,
        };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to record opening stock.";

        setError(message);

        return {
          success: false,
          error: message,
        };
      } finally {
        submittingRef.current = false;
        setIsSubmitting(false);
      }
    },
    [loadOptions],
  );

  useEffect(() => {
    void loadOptions();
  }, [loadOptions]);

  return {
    options,
    location: options?.location ?? null,
    variants: options?.variants ?? [],
    isLoading,
    isSubmitting,
    error,
    successMessage,
    loadOptions,
    createOpeningStock,
  };
}
