
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

export type StockReceiptUnit = {
  id: string;
  name: string;
  symbol: string;
  conversionFactor: string;
  isBase: boolean;
};

export type StockReceiptVariant = {
  id: string;
  itemId: string;
  itemName: string;
  variantName: string;
  sku: string | null;
  baseUnitId: string;
  units: StockReceiptUnit[];
  canReceive: boolean;
  receiptUnavailableReason: string | null;
  currentStock: string;
};

export type StockReceiptLocation = {
  id: string;
  name: string;
  location_code: string;
};

type StockReceiptOptions = {
  location: StockReceiptLocation;
  variants: StockReceiptVariant[];
};

export type CreateStockReceiptInput = {
  variantId: string;
  unitId: string;
  quantity: string;
  referenceType?: string | null;
  referenceId?: string | null;
  notes?: string | null;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  code?: string;
  data?: T;
  error?: {
    message?: string;
    code?: string;
  };
};

export function useStockReceipt() {
  const [location, setLocation] =
    useState<StockReceiptLocation | null>(null);

  const [variants, setVariants] =
    useState<StockReceiptVariant[]>([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] =
    useState<string | null>(null);

  const submittingRef = useRef(false);

  const fetchOptions = useCallback(async () => {
    setLoading(true);
    setError(null);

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

      setError(message);

      return {
        success: false as const,
        error: message,
      };
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchOptions();
  }, [fetchOptions]);

  const createReceipt = useCallback(
    async (input: CreateStockReceiptInput) => {
      if (submittingRef.current) {
        return {
          success: false,
          error: "A stock receipt is already being processed.",
        };
      }

      submittingRef.current = true;
      setSubmitting(true);
      setError(null);
      setSuccessMessage(null);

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

        const message =
          result.message || "Stock received successfully.";

        setSuccessMessage(message);

        const refreshResult = await fetchOptions();

        if (!refreshResult.success) {
          setError(
            "Stock was received successfully, but the options could not be refreshed. Please reload the page.",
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
            : "Unable to receive stock.";

        setError(message);

        return {
          success: false,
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
    error,
    successMessage,
    fetchOptions,
    createReceipt,
  };
}
