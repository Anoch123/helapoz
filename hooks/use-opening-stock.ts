
"use client";

import { ApiResponse, CreateOpeningStockInput, LoadOptionsConfig, OpeningStockOptions } from "@/lib/types/helper.type";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";

export function useOpeningStock() {
  const [options, setOptions] =
    useState<OpeningStockOptions | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submittingRef = useRef(false);

  const loadOptions = useCallback(
    async ({ silent = false }: LoadOptionsConfig = {}) => {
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

        if (!silent) {
          toast.error(message);
        }

        return {
          success: false as const,
          error: message,
        };
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const createOpeningStock = useCallback(
    async (input: CreateOpeningStockInput) => {
      if (submittingRef.current) {
        return {
          success: false as const,
          error: "An opening stock submission is already in progress.",
        };
      }

      submittingRef.current = true;
      setIsSubmitting(true);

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

        toast.success(
          result.message ??
            "Opening stock recorded successfully.",
        );

        // The stock operation has succeeded.
        // Refreshing the options must not change that result.
        const refreshResult = await loadOptions({
          silent: true,
        });

        if (!refreshResult.success) {
          toast.warning(
            "Opening stock was recorded, but the product list could not be refreshed. Please refresh the page.",
          );
        }

        return {
          success: true as const,
          data: result.data,
          refreshSuccess: refreshResult.success,
        };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to record opening stock.";

        toast.error(message);

        return {
          success: false as const,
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
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadOptions();
  }, [loadOptions]);

  return {
    options,
    location: options?.location ?? null,
    variants: options?.variants ?? [],
    isLoading,
    isSubmitting,
    loadOptions,
    createOpeningStock,
  };
}
