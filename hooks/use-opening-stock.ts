
"use client";

import {
  ApiResponse,
  CreateOpeningStockInput,
  LoadOptionsConfig,
  OpeningStockOptions,
} from "@/lib/types/helper.type";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { createOpeningStockSchema } from "@/lib/validations/opening-stock.schema";

export type OpeningStockFieldErrors = Partial<
  Record<"variantId" | "unitId" | "quantity" | "notes", string>
>;

export type CreateOpeningStockResult =
  | {
      success: true;
      data: unknown;
      refreshSuccess: boolean;
    }
  | {
      success: false;
      error: string;
      fieldErrors?: OpeningStockFieldErrors;
    };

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

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            result.message ??
              result.error?.message ??
              "Unable to load opening stock options.",
          );
        }

        setOptions(result.data);

        return { success: true as const };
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
    async (
      input: CreateOpeningStockInput,
    ): Promise<CreateOpeningStockResult> => {
      if (submittingRef.current) {
        return {
          success: false,
          error: "An opening stock submission is already in progress.",
        };
      }

      // Validate form values with Zod.
      const parsed = createOpeningStockSchema.safeParse(input);

      if (!parsed.success) {
        const fieldErrors: OpeningStockFieldErrors = {};

        for (const issue of parsed.error.issues) {
          const field = issue.path[0] as keyof OpeningStockFieldErrors;

          if (
            ["variantId", "unitId", "quantity", "notes"].includes(field) &&
            !fieldErrors[field]
          ) {
            fieldErrors[field] = issue.message;
          }
        }

        return {
          success: false,
          error: "Please correct the highlighted fields.",
          fieldErrors,
        };
      }

      // Validate that the unit belongs to the selected variant.
      const selectedVariant = options?.variants.find(
        (variant) => variant.id === parsed.data.variantId,
      );

      if (!selectedVariant || !selectedVariant.canSetOpeningStock) {
        return {
          success: false,
          error: "Please select a valid product for opening stock.",
          fieldErrors: {
            variantId: "Please select a valid product.",
          },
        };
      }

      const unitBelongsToVariant = selectedVariant.units.some(
        (unit) => unit.id === parsed.data.unitId,
      );

      if (!unitBelongsToVariant) {
        return {
          success: false,
          error: "Please select a valid unit.",
          fieldErrors: {
            unitId: "Please select a valid unit for this product.",
          },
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
              ...parsed.data,
              notes: parsed.data.notes || undefined,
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
          result.message ?? "Opening stock recorded successfully.",
        );

        const refreshResult = await loadOptions({ silent: true });

        if (!refreshResult.success) {
          toast.warning(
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

        toast.error(message);

        return {
          success: false,
          error: message,
        };
      } finally {
        submittingRef.current = false;
        setIsSubmitting(false);
      }
    },
    [loadOptions, options],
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
