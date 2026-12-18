
"use client";

import {
  ApiResponse,
  CreateStockReceiptInput,
  FetchOptionsConfig,
  StockReceiptLocation,
  StockReceiptOptions,
  StockReceiptVariant,
} from "@/lib/types/helper.type";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { toast } from "sonner";
import { createStockReceiptSchema } from "@/lib/validations/stock-receipt.schema";

export type StockReceiptFieldErrors = Partial<
  Record<
    | "variantId"
    | "unitId"
    | "quantity"
    | "referenceType"
    | "referenceId"
    | "notes",
    string
  >
>;

export type CreateStockReceiptResult =
  | {
      success: true;
      data: unknown;
      refreshSuccess: boolean;
    }
  | {
      success: false;
      error: string;
      fieldErrors?: StockReceiptFieldErrors;
    };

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
    async (
      input: CreateStockReceiptInput,
    ): Promise<CreateStockReceiptResult> => {
      if (submittingRef.current) {
        return {
          success: false,
          error: "A stock receipt is already being processed.",
        };
      }

      // Validate form values.
      const validation = createStockReceiptSchema.safeParse(input);

      if (!validation.success) {
        const fieldErrors: StockReceiptFieldErrors = {};

        for (const issue of validation.error.issues) {
          const field = issue.path[0];

          if (
            field === "variantId" ||
            field === "unitId" ||
            field === "quantity" ||
            field === "referenceType" ||
            field === "referenceId" ||
            field === "notes"
          ) {
            fieldErrors[field] ??= issue.message;
          }
        }

        return {
          success: false,
          error: "Please correct the highlighted fields.",
          fieldErrors,
        };
      }

      const parsed = validation.data;

      // Validate product availability.
      const selectedVariant = variants.find(
        (variant) => variant.id === parsed.variantId,
      );

      if (!selectedVariant) {
        return {
          success: false,
          error: "The selected product is unavailable.",
          fieldErrors: {
            variantId: "Please select an available product.",
          },
        };
      }

      // Validate that the selected unit belongs to this variant.
      const selectedUnit = selectedVariant.units.find(
        (unit) => unit.id === parsed.unitId,
      );

      if (!selectedUnit) {
        return {
          success: false,
          error: "The selected unit is unavailable.",
          fieldErrors: {
            unitId: "Please select a valid unit for this product.",
          },
        };
      }

      submittingRef.current = true;
      setSubmitting(true);

      try {
        const payload: CreateStockReceiptInput = {
          variantId: parsed.variantId,
          unitId: parsed.unitId,
          quantity: parsed.quantity,
          referenceType: parsed.referenceType || null,
          referenceId: parsed.referenceId || null,
          notes: parsed.notes || null,
        };

        const response = await fetch("/api/inventory/receipts", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...payload,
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

        const refreshResult = await fetchOptions({
          silent: true,
        });

        if (!refreshResult.success) {
          toast.warning(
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

        toast.error(message);

        return {
          success: false,
          error: message,
        };
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [fetchOptions, variants],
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
