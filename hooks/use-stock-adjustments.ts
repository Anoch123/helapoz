
"use client";

import { useCallback, useEffect, useState } from "react";

export type StockAdjustmentStatus =
  | "DRAFT"
  | "POSTED"
  | "CANCELLED";

export type StockAdjustmentLocation = {
  id: string;
  name: string;
  location_code: string;
};

export type StockAdjustmentUnit = {
  id: string;
  name: string;
  symbol: string;
};

export type StockAdjustmentVariant = {
  id: string;
  itemId: string;
  itemName: string;
  variantName: string;
  sku: string | null;
  baseUnit: StockAdjustmentUnit | null;
  canAdjust: boolean;
  unavailableReason: string | null;
};

export type StockAdjustmentOptions = {
  location: StockAdjustmentLocation;
  variants: StockAdjustmentVariant[];
};

export type CreateStockAdjustmentInput = {
  reason: string;
  notes?: string | null;
};

export type AddStockAdjustmentItemInput = {
  variantId: string;
  quantityDelta: string | number;
  notes?: string | null;
};

export type UpdateStockAdjustmentItemInput = {
  quantityDelta: string | number;
  notes?: string | null;
};

export type StockAdjustmentListItem = {
  id: string;
  shop_id: string;
  location_id: string;
  adjustment_number: string;
  reason: string;
  notes: string | null;
  status: StockAdjustmentStatus;
  created_by: string | null;
  posted_by: string | null;
  posted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type StockAdjustmentDetail = {
  id: string;
  shop_id: string;
  location_id: string;
  adjustment_number: string;
  reason: string;
  notes: string | null;
  status: StockAdjustmentStatus;
  created_by: string | null;
  posted_by: string | null;
  posted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type StockAdjustmentDetailItem = {
  id: string;
  variant_id: string;
  quantity_delta: number;
  notes: string | null;
  created_at: string;
  variant: {
    id: string;
    item_id: string;
    variant_name: string;
    sku: string | null;
    unit_id: string;
    itemName: string;
  } | null;
};

export type StockAdjustmentListFilters = {
  status?: StockAdjustmentStatus;
  locationId?: string;
  search?: string;
  limit?: number;
  offset?: number;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  code?: string;
  data?: T;
};

type StockAdjustmentListResponse = {
  adjustments: StockAdjustmentListItem[];
  total: number;
  limit: number;
  offset: number;
};

type StockAdjustmentDetailResponse = {
  adjustment: StockAdjustmentDetail;
  items: StockAdjustmentDetailItem[];
};

type CreateStockAdjustmentResponse = {
  adjustment: unknown;
  location: StockAdjustmentLocation;
};

export function useStockAdjustments() {
  const [adjustments, setAdjustments] = useState<
    StockAdjustmentListItem[]
  >([]);

  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] =
    useState<string | null>(null);

  const fetchAdjustments = useCallback(
    async (filters: StockAdjustmentListFilters = {}) => {
      setLoading(true);
      setError(null);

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
          },
        );

        const result: ApiResponse<StockAdjustmentListResponse> =
          await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            result.message || "Unable to load stock adjustments.",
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

        setError(message);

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
    async (input: CreateStockAdjustmentInput) => {
      setSubmitting(true);
      setError(null);
      setSuccessMessage(null);

      try {
        const response = await fetch(
          "/api/inventory/adjustments",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(input),
          },
        );

        const result: ApiResponse<CreateStockAdjustmentResponse> =
          await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            result.message || "Unable to create stock adjustment.",
          );
        }

        setSuccessMessage(
          result.message || "Stock adjustment created successfully.",
        );

        return {
          success: true,
          data: result.data,
        };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to create stock adjustment.";

        setError(message);

        return {
          success: false,
          error: message,
        };
      } finally {
        setSubmitting(false);
      }
    },
    [],
  );

  useEffect(() => {
    void fetchAdjustments();
  }, [fetchAdjustments]);

  return {
    adjustments,
    total,
    loading,
    submitting,
    error,
    successMessage,
    fetchAdjustments,
    createAdjustment,
  };
}

export function useStockAdjustmentOptions() {
  const [location, setLocation] =
    useState<StockAdjustmentLocation | null>(null);

  const [variants, setVariants] =
    useState<StockAdjustmentVariant[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOptions = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        "/api/inventory/adjustments/options",
        {
          method: "GET",
          cache: "no-store",
        },
      );

      const result: ApiResponse<StockAdjustmentOptions> =
        await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.message ||
            "Unable to load stock adjustment options.",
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

      setError(message);

      return {
        success: false,
        error: message,
      };
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchOptions();
  }, [fetchOptions]);

  return {
    location,
    variants,
    loading,
    error,
    fetchOptions,
  };
}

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

  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] =
    useState<string | null>(null);

  const fetchAdjustment = useCallback(async () => {
    if (!adjustmentId) {
      setError("Adjustment ID is required.");
      setLoading(false);

      return {
        success: false,
        error: "Adjustment ID is required.",
      };
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/inventory/adjustments/${adjustmentId}`,
        {
          method: "GET",
          cache: "no-store",
        },
      );

      const result: ApiResponse<StockAdjustmentDetailResponse> =
        await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.message || "Unable to load stock adjustment.",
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

      setError(message);

      return {
        success: false,
        error: message,
      };
    } finally {
      setLoading(false);
    }
  }, [adjustmentId]);

  const performAction = useCallback(
    async (
      path: string,
      method: "POST" | "PATCH" | "DELETE",
      body?: Record<string, unknown>,
      successText?: string,
    ) => {
      setSubmitting(true);
      setError(null);
      setSuccessMessage(null);

      try {
        const response = await fetch(
          `/api/inventory/adjustments/${adjustmentId}${path}`,
          {
            method,
            headers: body
              ? { "Content-Type": "application/json" }
              : undefined,
            body: body ? JSON.stringify(body) : undefined,
          },
        );

        const result: ApiResponse<unknown> =
          await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to complete adjustment operation.",
          );
        }

        setSuccessMessage(
          result.message || successText || "Operation completed successfully.",
        );

        await fetchAdjustment();

        return {
          success: true,
          data: result.data,
        };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to complete adjustment operation.";

        setError(message);

        return {
          success: false,
          error: message,
        };
      } finally {
        setSubmitting(false);
      }
    },
    [adjustmentId, fetchAdjustment],
  );

  const addItem = useCallback(
    (input: AddStockAdjustmentItemInput) =>
      performAction("/items", "POST", input),
    [performAction],
  );

  const updateItem = useCallback(
    (
      itemId: string,
      input: UpdateStockAdjustmentItemInput,
    ) =>
      performAction(
        `/items/${itemId}`,
        "PATCH",
        input,
      ),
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
    void fetchAdjustment();
  }, [fetchAdjustment]);

  return {
    adjustment,
    items,
    loading,
    submitting,
    error,
    successMessage,
    fetchAdjustment,
    addItem,
    updateItem,
    removeItem,
    postAdjustment,
    cancelAdjustment,
  };
}

