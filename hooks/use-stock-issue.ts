
"use client";

import {
  ApiResponse,
  CreateStockIssueInput,
  StockIssueLocation,
  StockIssueOptions,
  StockIssueVariant,
} from "@/lib/types/helper.type";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type { FormEvent } from "react";

import { getErrorMessage } from "@/lib/utils/helper-functions";
import { createStockIssueSchema } from "@/lib/validations/stock-issue.schema";
import { toast } from "sonner";

export type StockIssueFieldErrors = Partial<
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

export type StockIssueValidationResult =
  | { success: true }
  | {
      success: false;
      error: string;
      fieldErrors?: StockIssueFieldErrors;
    };

export type CreateStockIssueResult =
  | {
      success: true;
      data: unknown;
      refreshSuccess: boolean;
    }
  | {
      success: false;
      error: string;
      fieldErrors?: StockIssueFieldErrors;
    };

function getFieldErrors(
  issues: { path: PropertyKey[]; message: string }[],
): StockIssueFieldErrors {
  const fieldErrors: StockIssueFieldErrors = {};

  for (const issue of issues) {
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

  return fieldErrors;
}

export function useStockIssue() {
  const [location, setLocation] =
    useState<StockIssueLocation | null>(null);

  const [variants, setVariants] =
    useState<StockIssueVariant[]>([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const submittingRef = useRef(false);

  /* ---------------------------------------------------------------------- */
  /* Fetch options                                                          */
  /* ---------------------------------------------------------------------- */

  const fetchOptions = useCallback(
    async (options?: { showToast?: boolean }) => {
      const showToast = options?.showToast ?? true;

      try {
        const response = await fetch("/api/inventory/issues", {
          method: "GET",
          cache: "no-store",
        });

        const result: ApiResponse<StockIssueOptions> =
          await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            result.message ||
              result.error?.message ||
              "Unable to load stock issue options.",
          );
        }

        setLocation(result.data.location);
        setVariants(result.data.variants);

        return { success: true as const };
      } catch (error) {
        const message = getErrorMessage(
          error,
          "Unable to load stock issue options.",
        );

        if (showToast) {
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

  /* ---------------------------------------------------------------------- */
  /* Validate issue                                                         */
  /* ---------------------------------------------------------------------- */

  const validateIssue = useCallback(
    (input: CreateStockIssueInput): StockIssueValidationResult => {
      const validation = createStockIssueSchema.safeParse(input);

      if (!validation.success) {
        return {
          success: false,
          error: "Please correct the highlighted fields.",
          fieldErrors: getFieldErrors(validation.error.issues),
        };
      }

      const parsed = validation.data;

      const selectedVariant = variants.find(
        (variant) => variant.id === parsed.variantId,
      );

      if (!selectedVariant || !selectedVariant.canIssue) {
        return {
          success: false,
          error: "The selected product is unavailable for issuing.",
          fieldErrors: {
            variantId: "Please select an available product.",
          },
        };
      }

      const selectedUnit = selectedVariant.units.find(
        (unit) => unit.id === parsed.unitId,
      );

      if (!selectedUnit) {
        return {
          success: false,
          error: "The selected issue unit is unavailable.",
          fieldErrors: {
            unitId: "Please select a valid unit for this product.",
          },
        };
      }

      return { success: true };
    },
    [variants],
  );

  /* ---------------------------------------------------------------------- */
  /* Create stock issue                                                     */
  /* ---------------------------------------------------------------------- */

  const createIssue = useCallback(
    async (
      input: CreateStockIssueInput,
    ): Promise<CreateStockIssueResult> => {
      if (submittingRef.current) {
        return {
          success: false,
          error: "A stock issue is already being processed.",
        };
      }

      const validation = validateIssue(input);

      if (!validation.success) {
        return validation;
      }

      const parsed = createStockIssueSchema.safeParse(input);

      if (!parsed.success) {
        return {
          success: false,
          error: "Please correct the highlighted fields.",
          fieldErrors: getFieldErrors(parsed.error.issues),
        };
      }

      submittingRef.current = true;
      setSubmitting(true);

      try {
        const response = await fetch("/api/inventory/issues", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...parsed.data,
            referenceId: parsed.data.referenceId || null,
            notes: parsed.data.notes || null,
            idempotencyKey: crypto.randomUUID(),
          }),
        });

        const result: ApiResponse<unknown> =
          await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message ||
              result.error?.message ||
              "Unable to issue stock.",
          );
        }

        toast.success(
          result.message || "Stock issued successfully.",
        );

        const refreshResult = await fetchOptions({
          showToast: false,
        });

        if (!refreshResult.success) {
          toast.warning(
            "Stock was issued successfully, but the latest options could not be refreshed. Please refresh the page.",
          );
        }

        return {
          success: true,
          data: result.data,
          refreshSuccess: refreshResult.success,
        };
      } catch (error) {
        const message = getErrorMessage(
          error,
          "Unable to issue stock.",
        );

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
    [fetchOptions, validateIssue],
  );

  /* ---------------------------------------------------------------------- */
  /* Form submission                                                        */
  /* ---------------------------------------------------------------------- */

  const handleSubmit = useCallback(
    (
      event: FormEvent<HTMLFormElement>,
      input: CreateStockIssueInput,
    ): StockIssueValidationResult => {
      event.preventDefault();

      if (submittingRef.current) {
        return {
          success: false,
          error: "A stock issue is already being processed.",
        };
      }

      const validation = validateIssue(input);

      if (!validation.success) {
        return validation;
      }

      setConfirmOpen(true);

      return { success: true };
    },
    [validateIssue],
  );

  /* ---------------------------------------------------------------------- */
  /* Confirm stock issue                                                    */
  /* ---------------------------------------------------------------------- */

  const handleConfirm = useCallback(
    async (input: CreateStockIssueInput) => {
      if (submittingRef.current) {
        return {
          success: false as const,
          error: "A stock issue is already being processed.",
        };
      }

      const result = await createIssue(input);

      if (result.success) {
        setConfirmOpen(false);
      }

      return result;
    },
    [createIssue],
  );

  /* ---------------------------------------------------------------------- */
  /* Confirmation dialog                                                    */
  /* ---------------------------------------------------------------------- */

  const handleConfirmOpenChange = useCallback(
    (open: boolean) => {
      if (submittingRef.current) return;

      setConfirmOpen(open);
    },
    [],
  );

  return {
    location,
    variants,
    loading,
    submitting,
    confirmOpen,
    setConfirmOpen: handleConfirmOpenChange,
    fetchOptions,
    createIssue,
    validateIssue,
    handleSubmit,
    handleConfirm,
  };
}
