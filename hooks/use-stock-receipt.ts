
"use client";

import { ApiResponse, CreateStockReceiptInput, FetchOptionsConfig, StockReceiptLocation, StockReceiptOptions, StockReceiptVariant } from "@/lib/types/helper.type";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";

export function useStockReceipt() {
  const [location, setLocation] =
    useState<StockReceiptLocation | null>(null);

  const [variants, setVariants] =
    useState<StockReceiptVariant[]>([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const submittingRef = useRef(false);

  const fetchOptions = useCallback(
    async ({ silent = false }: FetchOptionsConfig = {}) => {
      try {
        const response = await fetch("/api/inventory/receipts", {
          method: "GET",
          cache: "no-store",
        });

        const result: ApiResponse<StockReceiptOptions> =
          await response.json();

        if (
          !response.ok ||
          !result.success ||
          !result.data ||
          !result.data.location ||
          !Array.isArray(result.data.variants)
        ) {
          throw new Error(
            result.message ||
              result.error?.message ||
              "Unable to load stock receipt options.",
          );
        }

        const validVariants = result.data.variants.every(
          (variant) =>
            typeof variant.currentStock === "string" &&
            Number.isFinite(Number(variant.currentStock)) &&
            Array.isArray(variant.units),
        );

        if (!validVariants) {
          throw new Error(
            "Stock receipt options are missing valid current stock quantities.",
          );
        }

        setLocation(result.data.location);
        setVariants(result.data.variants);

        return { success: true as const };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load stock receipt options.";

        if (!silent) {
          toast.error(message);
        }

        return {
          success: false as const,
          error: message,
        };
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchOptions();
  }, [fetchOptions]);

  const createReceipt = useCallback(
    async (input: CreateStockReceiptInput) => {
      if (submittingRef.current) {
        return {
          success: false as const,
          error: "A stock receipt is already being processed.",
        };
      }

      submittingRef.current = true;
      setSubmitting(true);

      try {
        const response = await fetch("/api/inventory/receipts", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...input,
            idempotencyKey: crypto.randomUUID(),
          }),
        });

        const result: ApiResponse<unknown> =
          await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message ||
              result.error?.message ||
              "Unable to receive stock.",
          );
        }

        toast.success(
          result.message || "Stock received successfully.",
        );

        // Refresh options without displaying a second notification.
        const refreshResult = await fetchOptions({
          silent: true,
        });

        if (!refreshResult.success) {
          toast.warning(
            "Stock was received successfully, but the options could not be refreshed. Please reload the page.",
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
            : "Unable to receive stock.";

        toast.error(message);

        return {
          success: false as const,
          error: message,
        };
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [fetchOptions],
  );

  return {
    location,
    variants,
    loading,
    submitting,
    fetchOptions,
    createReceipt,
  };
}
