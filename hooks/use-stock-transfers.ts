
"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";
import { toast } from "sonner";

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

function getErrorMessage(
  error: unknown,
  fallback: string,
): string {
  return error instanceof Error ? error.message : fallback;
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

  const fetchTransfers = useCallback(
    async (filters: StockTransferFilters = {}) => {
      try {
        setLoading(true);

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
      } catch (error) {
        const message = getErrorMessage(
          error,
          "Unable to load stock transfers.",
        );

        toast.error(message);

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

        toast.success("Stock transfer created successfully.");

        return {
          success: true as const,
          data,
        };
      } catch (error) {
        const message = getErrorMessage(
          error,
          "Unable to create stock transfer.",
        );

        toast.error(message);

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

  const fetchOptions = useCallback(async () => {
    try {
      setLoading(true);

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
    } catch (error) {
      const message = getErrorMessage(
        error,
        "Unable to load stock transfer options.",
      );

      toast.error(message);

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
    } catch (error) {
      const message = getErrorMessage(
        error,
        "Unable to load stock transfer.",
      );

      toast.error(message);

      return {
        success: false as const,
        error: message,
      };
    } finally {
      setLoading(false);
    }
  }, [transferId]);

  /* -------------------------------------------------------
     COMMON MUTATION HANDLER
  ------------------------------------------------------- */

  const performAction = useCallback(
    async <T = unknown>(
      {
        path,
        method,
        body,
      }: ActionInput,
      successMessage: string,
    ): Promise<MutationResult<T>> => {
      if (!transferId) {
        const message = "Transfer ID is required.";

        toast.error(message);

        return {
          success: false,
          error: message,
        };
      }

      try {
        setSubmitting(true);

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

        toast.success(successMessage);

        return {
          success: true,
          data,
        };
      } catch (error) {
        const message = getErrorMessage(
          error,
          "Unable to complete stock transfer operation.",
        );

        toast.error(message);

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

  /* -------------------------------------------------------
     ADD ITEM
  ------------------------------------------------------- */

  const addItem = useCallback(
    (input: AddStockTransferItemInput) =>
      performAction(
        {
          path: "/items",
          method: "POST",
          body: input,
        },
        "Product added to transfer successfully.",
      ),
    [performAction],
  );

  /* -------------------------------------------------------
     UPDATE ITEM
  ------------------------------------------------------- */

  const updateItem = useCallback(
    (
      itemId: string,
      input: UpdateStockTransferItemInput,
    ) =>
      performAction(
        {
          path: `/items/${itemId}`,
          method: "PATCH",
          body: input,
        },
        "Transfer quantity updated successfully.",
      ),
    [performAction],
  );

  /* -------------------------------------------------------
     REMOVE ITEM
  ------------------------------------------------------- */

  const removeItem = useCallback(
    (itemId: string) =>
      performAction(
        {
          path: `/items/${itemId}`,
          method: "DELETE",
        },
        "Product removed from transfer successfully.",
      ),
    [performAction],
  );

  /* -------------------------------------------------------
     SHIP TRANSFER
  ------------------------------------------------------- */

  const shipTransfer = useCallback(
    () =>
      performAction(
        {
          path: "/ship",
          method: "POST",
        },
        "Stock transfer shipped successfully.",
      ),
    [performAction],
  );

  /* -------------------------------------------------------
     RECEIVE TRANSFER
  ------------------------------------------------------- */

  const receiveTransfer = useCallback(
    () =>
      performAction(
        {
          path: "/receive",
          method: "POST",
        },
        "Stock transfer received successfully.",
      ),
    [performAction],
  );

  /* -------------------------------------------------------
     CANCEL TRANSFER
  ------------------------------------------------------- */

  const cancelTransfer = useCallback(
    () =>
      performAction(
        {
          path: "/cancel",
          method: "POST",
        },
        "Stock transfer cancelled successfully.",
      ),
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
    fetchTransfer,
    addItem,
    updateItem,
    removeItem,
    shipTransfer,
    receiveTransfer,
    cancelTransfer,
  };
}
