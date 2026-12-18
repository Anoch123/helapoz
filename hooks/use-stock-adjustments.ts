
"use client";

import {
  AddStockAdjustmentItemInput,
  ApiResponse,
  CreateStockAdjustmentInput,
  CreateStockAdjustmentResponse,
  StockAdjustmentDetail,
  StockAdjustmentDetailItem,
  StockAdjustmentDetailResponse,
  StockAdjustmentListFilters,
  StockAdjustmentListItem,
  StockAdjustmentListResponse,
  StockAdjustmentLocation,
  StockAdjustmentOptions,
  StockAdjustmentVariant,
  UpdateStockAdjustmentItemInput,
} from "@/lib/types/helper.type";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import {
  createStockAdjustmentSchema,
} from "@/lib/validations/stock-adjustment.schema";

import {
  addStockAdjustmentItemSchema,
  updateStockAdjustmentItemSchema,
} from "@/lib/validations/stock-adjustment-item.schema";

type FetchOptions = {
  silent?: boolean;
};

type StockAdjustmentFieldErrors = {
  reason?: string;
  notes?: string;
};

function getErrorMessage<T>(
  result: ApiResponse<T>,
  fallback: string,
) {
  return result.message || fallback;
}

/* -------------------------------------------------------------------------- */
/* STOCK ADJUSTMENTS LIST                                                     */
/* -------------------------------------------------------------------------- */

export function useStockAdjustments() {
  const [adjustments, setAdjustments] = useState<
    StockAdjustmentListItem[]
  >([]);

  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [fieldErrors, setFieldErrors] =
    useState<StockAdjustmentFieldErrors>({});

  const clearFieldError = useCallback(
    (field: keyof StockAdjustmentFieldErrors) => {
      setFieldErrors((current) => {
        if (!current[field]) return current;

        const next = { ...current };
        delete next[field];

        return next;
      });
    },
    [],
  );

  const clearFieldErrors = useCallback(() => {
    setFieldErrors({});
  }, []);

  const fetchAdjustments = useCallback(
    async (
      filters: StockAdjustmentListFilters = {},
      options: FetchOptions = {},
    ) => {
      setLoading(true);

      try {
        const params = new URLSearchParams();

        if (filters.status) {
          params.set("status", filters.status);
        }

        if (filters.locationId) {
          params.set("locationId", filters.locationId);
        }

        if (filters.search) {
          params.set("search", filters.search);
        }

        if (filters.limit !== undefined) {
          params.set("limit", String(filters.limit));
        }

        if (filters.offset !== undefined) {
          params.set("offset", String(filters.offset));
        }

        const query = params.toString();

        const response = await fetch(
          `/api/inventory/adjustments${query ? `?${query}` : ""}`,
          {
            method: "GET",
            cache: "no-store",
            headers: {
              Accept: "application/json",
            },
          },
        );

        const result: ApiResponse<StockAdjustmentListResponse> =
          await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            getErrorMessage(
              result,
              "Unable to load stock adjustments.",
            ),
          );
        }

        setAdjustments(result.data.adjustments);
        setTotal(result.data.total);

        return {
          success: true,
          data: result.data,
        };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load stock adjustments.";

        if (!options.silent) {
          toast.error(message);
        }

        return {
          success: false,
          error: message,
        };
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const createAdjustment = useCallback(
    async (input: CreateStockAdjustmentInput): Promise<boolean> => {
      if (submitting) {
        return false;
      }

      setFieldErrors({});

      const validation =
        createStockAdjustmentSchema.safeParse(input);

      if (!validation.success) {
        const errors: StockAdjustmentFieldErrors = {};

        for (const issue of validation.error.issues) {
          const field = issue.path[0];

          if (
            (field === "reason" || field === "notes") &&
            !errors[field]
          ) {
            errors[field] = issue.message;
          }
        }

        setFieldErrors(errors);

        return false;
      }

      setSubmitting(true);

      try {
        const response = await fetch("/api/inventory/adjustments", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            reason: validation.data.reason,
            notes: validation.data.notes || null,
          }),
        });

        const result: ApiResponse<CreateStockAdjustmentResponse> =
          await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            getErrorMessage(
              result,
              "Unable to create stock adjustment.",
            ),
          );
        }

        toast.success(
          result.message ||
            "Stock adjustment created successfully.",
        );

        setFieldErrors({});

        return true;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to create stock adjustment.";

        toast.error(message);

        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [submitting],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchAdjustments();
  }, [fetchAdjustments]);

  return {
    adjustments,
    total,
    loading,
    submitting,
    fieldErrors,
    clearFieldError,
    clearFieldErrors,
    fetchAdjustments,
    createAdjustment,
  };
}

/* -------------------------------------------------------------------------- */
/* STOCK ADJUSTMENT OPTIONS                                                   */
/* -------------------------------------------------------------------------- */

export function useStockAdjustmentOptions() {
  const [location, setLocation] =
    useState<StockAdjustmentLocation | null>(null);

  const [variants, setVariants] =
    useState<StockAdjustmentVariant[]>([]);

  const [loading, setLoading] = useState(true);

  const fetchOptions = useCallback(
    async (options: FetchOptions = {}) => {
      try {
        const response = await fetch(
          "/api/inventory/adjustments/options",
          {
            method: "GET",
            cache: "no-store",
            headers: {
              Accept: "application/json",
            },
          },
        );

        const result: ApiResponse<StockAdjustmentOptions> =
          await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            getErrorMessage(
              result,
              "Unable to load stock adjustment options.",
            ),
          );
        }

        setLocation(result.data.location);
        setVariants(result.data.variants);

        return {
          success: true,
          data: result.data,
        };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load stock adjustment options.";

        if (!options.silent) {
          toast.error(message);
        }

        return {
          success: false,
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

  return {
    location,
    variants,
    loading,
    fetchOptions,
  };
}

/* -------------------------------------------------------------------------- */
/* STOCK ADJUSTMENT DETAIL                                                    */
/* -------------------------------------------------------------------------- */

export function useStockAdjustmentDetail(
  adjustmentId: string,
) {
  const [adjustment, setAdjustment] =
    useState<StockAdjustmentDetail | null>(null);

  const [items, setItems] = useState<
    StockAdjustmentDetailItem[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchAdjustment = useCallback(
    async (options: FetchOptions = {}) => {
      if (!adjustmentId) {
        const message = "Adjustment ID is required.";

        if (!options.silent) {
          toast.error(message);
        }

        setLoading(false);

        return {
          success: false,
          error: message,
        };
      }

      setLoading(true);

      try {
        const response = await fetch(
          `/api/inventory/adjustments/${adjustmentId}`,
          {
            method: "GET",
            cache: "no-store",
            headers: {
              Accept: "application/json",
            },
          },
        );

        const result: ApiResponse<StockAdjustmentDetailResponse> =
          await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            getErrorMessage(
              result,
              "Unable to load stock adjustment.",
            ),
          );
        }

        setAdjustment(result.data.adjustment);
        setItems(result.data.items);

        return {
          success: true,
          data: result.data,
        };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load stock adjustment.";

        if (!options.silent) {
          toast.error(message);
        }

        return {
          success: false,
          error: message,
        };
      } finally {
        setLoading(false);
      }
    },
    [adjustmentId],
  );

  const performAction = useCallback(
    async (
      path: string,
      method: "POST" | "PATCH" | "DELETE",
      body?: Record<string, unknown>,
      successText?: string,
    ) => {
      if (submitting) {
        return {
          success: false,
          error: "An adjustment operation is already in progress.",
        };
      }

      setSubmitting(true);

      try {
        const response = await fetch(
          `/api/inventory/adjustments/${adjustmentId}${path}`,
          {
            method,
            headers: {
              Accept: "application/json",
              ...(body
                ? { "Content-Type": "application/json" }
                : {}),
            },
            body: body ? JSON.stringify(body) : undefined,
          },
        );

        const result: ApiResponse<unknown> =
          await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            getErrorMessage(
              result,
              "Unable to complete adjustment operation.",
            ),
          );
        }

        toast.success(
          result.message ||
            successText ||
            "Operation completed successfully.",
        );

        const refreshResult = await fetchAdjustment({
          silent: true,
        });

        if (!refreshResult.success) {
          toast.warning(
            "The adjustment was updated, but its latest details could not be refreshed. Please refresh the page.",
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
            : "Unable to complete adjustment operation.";

        toast.error(message);

        return {
          success: false,
          error: message,
        };
      } finally {
        setSubmitting(false);
      }
    },
    [adjustmentId, fetchAdjustment, submitting],
  );

  const addItem = useCallback(
    async (input: AddStockAdjustmentItemInput) => {
      const validation =
        addStockAdjustmentItemSchema.safeParse(input);

      if (!validation.success) {
        const message = validation.error.issues[0]?.message ||
          "Please check the adjustment item details.";

        toast.error(message);

        return {
          success: false,
          error: message,
        };
      }

      return performAction(
        "/items",
        "POST",
        validation.data,
      );
    },
    [performAction],
  );

  const updateItem = useCallback(
    async (
      itemId: string,
      input: UpdateStockAdjustmentItemInput,
    ) => {
      const validation =
        updateStockAdjustmentItemSchema.safeParse(input);

      if (!validation.success) {
        const message = validation.error.issues[0]?.message ||
          "Please check the adjustment item details.";

        toast.error(message);

        return {
          success: false,
          error: message,
        };
      }

      return performAction(
        `/items/${itemId}`,
        "PATCH",
        validation.data,
      );
    },
    [performAction],
  );

  const removeItem = useCallback(
    (itemId: string) =>
      performAction(`/items/${itemId}`, "DELETE"),
    [performAction],
  );

  const postAdjustment = useCallback(
    () =>
      performAction(
        "/post",
        "POST",
        undefined,
        "Stock adjustment posted successfully.",
      ),
    [performAction],
  );

  const cancelAdjustment = useCallback(
    () =>
      performAction(
        "/cancel",
        "POST",
        undefined,
        "Stock adjustment cancelled successfully.",
      ),
    [performAction],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchAdjustment();
  }, [fetchAdjustment]);

  return {
    adjustment,
    items,
    loading,
    submitting,
    fetchAdjustment,
    addItem,
    updateItem,
    removeItem,
    postAdjustment,
    cancelAdjustment,
  };
}
