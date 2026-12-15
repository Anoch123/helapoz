
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { FormEvent } from "react";

export type StockIssueUnit = {
  id: string;
  name: string;
  symbol: string;
  conversionFactor: string;
  isBase: boolean;
};

export type StockIssueVariant = {
  id: string;
  itemId: string;
  itemName: string;
  variantName: string;
  sku: string | null;
  baseUnitId: string;
  units: StockIssueUnit[];
  canIssue: boolean;
  issueUnavailableReason: string | null;
};

export type StockIssueLocation = {
  id: string;
  name: string;
  location_code: string;
};

type StockIssueOptions = {
  location: StockIssueLocation;
  variants: StockIssueVariant[];
};

export type CreateStockIssueInput = {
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

export function useStockIssue() {
  const [location, setLocation] =
    useState<StockIssueLocation | null>(null);

  const [variants, setVariants] =
    useState<StockIssueVariant[]>([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] =
    useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const submittingRef = useRef(false);

  const fetchOptions = useCallback(async () => {
    setLoading(true);
    setError(null);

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
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to load stock issue options.";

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

  const createIssue = useCallback(
    async (input: CreateStockIssueInput) => {
      if (submittingRef.current) {
        return {
          success: false as const,
          error: "A stock issue is already being processed.",
        };
      }

      submittingRef.current = true;
      setSubmitting(true);
      setError(null);
      setSuccessMessage(null);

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

        setSuccessMessage(
          result.message || "Stock issued successfully.",
        );

        // The stock issue succeeded. A refresh failure must not
        // make the user think the issue itself failed.
        const refreshResult = await fetchOptions();

        if (!refreshResult.success) {
          setError(
            "Stock was issued successfully, but the latest options could not be refreshed. Please refresh the page.",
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
            : "Unable to issue stock.";

        setError(message);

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

  // Step 1: validate the form and open the confirmation dialog.
  const handleSubmit = useCallback(
    (
      event: FormEvent<HTMLFormElement>,
      canSubmit: boolean,
    ) => {
      event.preventDefault();

      if (!canSubmit || submittingRef.current) return;

      setError(null);
      setConfirmOpen(true);
    },
    [],
  );

  // Step 2: submit the issue after the user confirms.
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
    error,
    successMessage,
    confirmOpen,
    setConfirmOpen: handleConfirmOpenChange,
    fetchOptions,
    createIssue,
    handleSubmit,
    handleConfirm,
  };
}
