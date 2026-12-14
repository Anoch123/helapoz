
"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

/* =========================================================
   TYPES
========================================================= */

export type StockTransferStatus =
  | "DRAFT"
  | "IN_TRANSIT"
  | "COMPLETED"
  | "CANCELLED";

export type StockTransferLocation = {
  id: string;
  name: string;
  location_code: string | null;
  is_default?: boolean;
};

export type StockTransferUnit = {
  id: string;
  name: string;
  symbol: string;
};

export type StockTransferVariant = {
  id: string;
  itemId: string;
  itemName: string;
  variantName: string;
  sku: string | null;
  baseUnit: StockTransferUnit | null;
  canTransfer: boolean;
  unavailableReason: string | null;
};

export type StockTransferOptions = {
  locations: StockTransferLocation[];
  variants: StockTransferVariant[];
};

export type CreateStockTransferInput = {
  sourceLocationId?: string;
  destinationLocationId: string;
  notes?: string | null;
};

export type AddStockTransferItemInput = {
  variantId: string;
  quantity: string | number;
};

export type UpdateStockTransferItemInput = {
  quantity: string | number;
};

export type StockTransfer = {
  id: string;
  shop_id: string;
  transfer_number: string;
  source_location_id: string;
  destination_location_id: string;
  status: StockTransferStatus;
  notes: string | null;
  created_by: string | null;
  shipped_by: string | null;
  received_by: string | null;
  shipped_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  sourceLocation?: StockTransferLocation | null;
  destinationLocation?: StockTransferLocation | null;
};

export type StockTransferListItem = StockTransfer;

export type StockTransferListResponse = {
  transfers: StockTransferListItem[];
  total: number;
  limit: number;
  offset: number;
};

export type StockTransferDetailItem = {
  id: string;
  variant_id: string;
  quantity: number | string;
  created_at: string;
  variant: {
    id: string;
    item_id: string;
    variant_name: string;
    sku: string | null;
    unit_id: string;
    itemName: string;
    baseUnit: StockTransferUnit | null;
  } | null;
};

export type StockTransferDetailResponse = {
  transfer: StockTransfer;
  items: StockTransferDetailItem[];
};

export type StockTransferFilters = {
  locationId?: string;
  status?: StockTransferStatus;
  sourceLocationId?: string;
  destinationLocationId?: string;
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

type MutationResult<T = unknown> = {
  success: boolean;
  data?: T;
  error?: string;
};

type ActionInput = {
  path: string;
  method: "POST" | "PATCH" | "DELETE";
  body?: unknown;
};

/* =========================================================
   API HELPER
========================================================= */

async function parseApiResponse<T>(
  response: Response,
): Promise<T> {
  let result: ApiResponse<T>;

  try {
    result = await response.json();
  } catch {
    throw new Error("Unable to process server response.");
  }

  if (
    !response.ok ||
    !result.success ||
    result.data === undefined
  ) {
    throw new Error(
      result.message ||
        "Unable to complete stock transfer operation.",
    );
  }

  return result.data;
}

/* =========================================================
   STOCK TRANSFER LIST
========================================================= */

export function useStockTransfers() {
  const [transfers, setTransfers] = useState<
    StockTransferListItem[]
  >([]);

  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<
    string | null
  >(null);

  const fetchTransfers = useCallback(
    async (filters: StockTransferFilters = {}) => {
      try {
        setLoading(true);
        setError(null);

        const params = new URLSearchParams();

        if (filters.locationId) {
          params.set("locationId", filters.locationId);
        }

        if (filters.status) {
          params.set("status", filters.status);
        }

        if (filters.sourceLocationId) {
          params.set(
            "sourceLocationId",
            filters.sourceLocationId,
          );
        }

        if (filters.destinationLocationId) {
          params.set(
            "destinationLocationId",
            filters.destinationLocationId,
          );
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
          `/api/inventory/transfers${query ? `?${query}` : ""}`,
          {
            method: "GET",
            cache: "no-store",
          },
        );

        const data =
          await parseApiResponse<StockTransferListResponse>(
            response,
          );

        setTransfers(data.transfers);
        setTotal(data.total);

        return {
          success: true as const,
          data,
        };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load stock transfers.";

        setError(message);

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

  const createTransfer = useCallback(
    async (input: CreateStockTransferInput) => {
      try {
        setSubmitting(true);
        setError(null);
        setSuccessMessage(null);

        const response = await fetch(
          "/api/inventory/transfers",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(input),
          },
        );

        const data = await parseApiResponse<{
          transfer: unknown;
          sourceLocation: StockTransferLocation;
          destinationLocation: StockTransferLocation;
        }>(response);

        setSuccessMessage(
          "Stock transfer created successfully.",
        );

        return {
          success: true as const,
          data,
        };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to create stock transfer.";

        setError(message);

        return {
          success: false as const,
          error: message,
        };
      } finally {
        setSubmitting(false);
      }
    },
    [],
  );

  return {
    transfers,
    total,
    loading,
    submitting,
    error,
    successMessage,
    fetchTransfers,
    createTransfer,
  };
}

/* =========================================================
   STOCK TRANSFER OPTIONS
========================================================= */

export function useStockTransferOptions() {
  const [options, setOptions] =
    useState<StockTransferOptions>({
      locations: [],
      variants: [],
    });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOptions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        "/api/inventory/transfers/options",
        {
          method: "GET",
          cache: "no-store",
        },
      );

      const data =
        await parseApiResponse<StockTransferOptions>(
          response,
        );

      setOptions(data);

      return {
        success: true as const,
        data,
      };
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to load stock transfer options.";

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

  return {
    ...options,
    loading,
    error,
    fetchOptions,
  };
}

/* =========================================================
   STOCK TRANSFER DETAIL
========================================================= */

export function useStockTransferDetail(
  transferId: string | null,
) {
  const [transfer, setTransfer] =
    useState<StockTransfer | null>(null);

  const [items, setItems] = useState<
    StockTransferDetailItem[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<
    string | null
  >(null);

  const fetchTransfer = useCallback(async () => {
    if (!transferId) {
      setTransfer(null);
      setItems([]);
      setLoading(false);

      return {
        success: false as const,
        error: "Transfer ID is required.",
      };
    }

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        `/api/inventory/transfers/${transferId}`,
        {
          method: "GET",
          cache: "no-store",
        },
      );

      const data =
        await parseApiResponse<StockTransferDetailResponse>(
          response,
        );

      setTransfer(data.transfer);
      setItems(data.items);

      return {
        success: true as const,
        data,
      };
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to load stock transfer.";

      setError(message);

      return {
        success: false as const,
        error: message,
      };
    } finally {
      setLoading(false);
    }
  }, [transferId]);

  const performAction = useCallback(
    async <T = unknown>({
      path,
      method,
      body,
    }: ActionInput): Promise<MutationResult<T>> => {
      if (!transferId) {
        const message = "Transfer ID is required.";
        setError(message);

        return {
          success: false,
          error: message,
        };
      }

      try {
        setSubmitting(true);
        setError(null);
        setSuccessMessage(null);

        const response = await fetch(
          `/api/inventory/transfers/${transferId}${path}`,
          {
            method,
            headers: body
              ? {
                  "Content-Type": "application/json",
                }
              : undefined,
            body: body ? JSON.stringify(body) : undefined,
          },
        );

        const data = await parseApiResponse<T>(response);

        const refreshResult = await fetchTransfer();

        if (!refreshResult.success) {
          return {
            success: false,
            error: refreshResult.error,
          };
        }

        setSuccessMessage(
          "Stock transfer updated successfully.",
        );

        return {
          success: true,
          data,
        };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to complete stock transfer operation.";

        setError(message);

        return {
          success: false,
          error: message,
        };
      } finally {
        setSubmitting(false);
      }
    },
    [transferId, fetchTransfer],
  );

  const addItem = useCallback(
    (input: AddStockTransferItemInput) =>
      performAction({
        path: "/items",
        method: "POST",
        body: input,
      }),
    [performAction],
  );

  const updateItem = useCallback(
    (
      itemId: string,
      input: UpdateStockTransferItemInput,
    ) =>
      performAction({
        path: `/items/${itemId}`,
        method: "PATCH",
        body: input,
      }),
    [performAction],
  );

  const removeItem = useCallback(
    (itemId: string) =>
      performAction({
        path: `/items/${itemId}`,
        method: "DELETE",
      }),
    [performAction],
  );

  const shipTransfer = useCallback(
    () =>
      performAction({
        path: "/ship",
        method: "POST",
      }),
    [performAction],
  );

  const receiveTransfer = useCallback(
    () =>
      performAction({
        path: "/receive",
        method: "POST",
      }),
    [performAction],
  );

  const cancelTransfer = useCallback(
    () =>
      performAction({
        path: "/cancel",
        method: "POST",
      }),
    [performAction],
  );

  useEffect(() => {
    void fetchTransfer();
  }, [fetchTransfer]);

  return {
    transfer,
    items,
    loading,
    submitting,
    error,
    successMessage,
    fetchTransfer,
    addItem,
    updateItem,
    removeItem,
    shipTransfer,
    receiveTransfer,
    cancelTransfer,
  };
}
