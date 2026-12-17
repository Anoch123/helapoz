
"use client";

import { ApiResponse, CreateStockIssueInput, StockIssueLocation, StockIssueOptions, StockIssueVariant } from "@/lib/types/helper.type";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { FormEvent } from "react";
import { toast } from "sonner";

function getErrorMessage(
  error: unknown,
  fallback: string,
): string {
  return error instanceof Error ? error.message : fallback;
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
  /* Create stock issue                                                     */
  /* ---------------------------------------------------------------------- */

  const createIssue = useCallback(
    async (input: CreateStockIssueInput) => {
      if (submittingRef.current) {
        toast.error("A stock issue is already being processed.");

        return {
          success: false as const,
          error: "A stock issue is already being processed.",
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
              "Unable to issue stock.",
          );
        }

        toast.success(
          result.message || "Stock issued successfully.",
        );

        // The issue has succeeded. Refreshing options is a separate operation.
        const refreshResult = await fetchOptions({
          showToast: false,
        });

        if (!refreshResult.success) {
          toast.warning(
            "Stock was issued successfully, but the latest options could not be refreshed. Please refresh the page.",
          );
        }

        return {
          success: true as const,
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

  /* ---------------------------------------------------------------------- */
  /* Form submission                                                        */
  /* ---------------------------------------------------------------------- */

  // Step 1: validate the form and open the confirmation dialog.
  const handleSubmit = useCallback(
    (
      event: FormEvent<HTMLFormElement>,
      canSubmit: boolean,
    ) => {
      event.preventDefault();

      if (submittingRef.current) return;

      if (!canSubmit) {
        toast.error("Please complete the required stock issue details.");
        return;
      }

      setConfirmOpen(true);
    },
    [],
  );

  /* ---------------------------------------------------------------------- */
  /* Confirm stock issue                                                    */
  /* ---------------------------------------------------------------------- */

  // Step 2: submit the issue after the user confirms.
  const handleConfirm = useCallback(
    async (input: CreateStockIssueInput) => {
      if (submittingRef.current) {
        toast.error("A stock issue is already being processed.");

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

  /* ---------------------------------------------------------------------- */
  /* Return                                                                 */
  /* ---------------------------------------------------------------------- */

  return {
    location,
    variants,
    loading,
    submitting,
    confirmOpen,
    setConfirmOpen: handleConfirmOpenChange,
    fetchOptions,
    createIssue,
    handleSubmit,
    handleConfirm,
  };
}
