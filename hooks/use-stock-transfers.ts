
"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  ActionInput,
  AddStockTransferItemInput,
  ApiResponse,
  CreateStockTransferInput,
  MutationResult,
  StockTransfer,
  StockTransferDetailItem,
  StockTransferDetailResponse,
  StockTransferFilters,
  StockTransferListItem,
  StockTransferListResponse,
  StockTransferLocation,
  StockTransferOptions,
  UpdateStockTransferItemInput,
} from "@/lib/types/helper.type";

import { getErrorMessage } from "@/lib/utils/helper-functions";
import { toast } from "sonner";

import { createStockTransferSchema } from "@/lib/validations/stock-transfer.schema";

import {
  addStockTransferItemSchema,
  updateStockTransferItemSchema,
} from "@/lib/validations/stock-transfer-item.schema";

/* =========================================================
   API RESPONSE HANDLER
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

  /* -------------------------------------------------------
     CREATE TRANSFER
  ------------------------------------------------------- */

  const createTransfer = useCallback(
    async (input: CreateStockTransferInput) => {
      const validation =
        createStockTransferSchema.safeParse(input);

      if (!validation.success) {
        const message =
          validation.error.issues[0]?.message ??
          "Please check the transfer details.";

        toast.error(message);

        return {
          success: false as const,
          error: message,
        };
      }

      try {
        setSubmitting(true);

        const response = await fetch(
          "/api/inventory/transfers",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              ...validation.data,
              notes: validation.data.notes || null,
            }),
          },
        );

        const data = await parseApiResponse<{
          transfer: unknown;
          sourceLocation: StockTransferLocation;
          destinationLocation: StockTransferLocation;
        }>(response);

        toast.success(
          "Stock transfer created successfully.",
        );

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
    // eslint-disable-next-line react-hooks/set-state-in-effect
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

  /* -------------------------------------------------------
     FETCH TRANSFER
  ------------------------------------------------------- */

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
            body: body
              ? JSON.stringify(body)
              : undefined,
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
    (input: AddStockTransferItemInput) => {
      const validation =
        addStockTransferItemSchema.safeParse(input);

      if (!validation.success) {
        const message =
          validation.error.issues[0]?.message ??
          "Please check the product and quantity.";

        toast.error(message);

        return Promise.resolve({
          success: false as const,
          error: message,
        });
      }

      return performAction(
        {
          path: "/items",
          method: "POST",
          body: validation.data,
        },
        "Product added to transfer successfully.",
      );
    },
    [performAction],
  );

  /* -------------------------------------------------------
     UPDATE ITEM
  ------------------------------------------------------- */

  const updateItem = useCallback(
    (
      itemId: string,
      input: UpdateStockTransferItemInput,
    ) => {
      if (!itemId.trim()) {
        const message = "Transfer item ID is required.";

        toast.error(message);

        return Promise.resolve({
          success: false as const,
          error: message,
        });
      }

      const validation =
        updateStockTransferItemSchema.safeParse(input);

      if (!validation.success) {
        const message =
          validation.error.issues[0]?.message ??
          "Please enter a valid transfer quantity.";

        toast.error(message);

        return Promise.resolve({
          success: false as const,
          error: message,
        });
      }

      return performAction(
        {
          path: `/items/${itemId}`,
          method: "PATCH",
          body: validation.data,
        },
        "Transfer quantity updated successfully.",
      );
    },
    [performAction],
  );

  /* -------------------------------------------------------
     REMOVE ITEM
  ------------------------------------------------------- */

  const removeItem = useCallback(
    (itemId: string) => {
      if (!itemId.trim()) {
        const message = "Transfer item ID is required.";

        toast.error(message);

        return Promise.resolve({
          success: false as const,
          error: message,
        });
      }

      return performAction(
        {
          path: `/items/${itemId}`,
          method: "DELETE",
        },
        "Product removed from transfer successfully.",
      );
    },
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

  /* -------------------------------------------------------
     INITIAL FETCH
  ------------------------------------------------------- */

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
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
