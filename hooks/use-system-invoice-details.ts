
"use client";

import { SystemInvoiceDetails } from "@/lib/services/system.invoice.service";
import { ApiResponse, InvoiceDetails } from "@/lib/types/helper.type";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { getErrorMessage } from "@/lib/utils/helper-functions";

export function useSystemInvoiceDetails(invoiceId: string) {
  const [invoice, setInvoice] = useState<SystemInvoiceDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchInvoice() {
      try {
        const response = await fetch(
          `/api/system-invoices/${encodeURIComponent(invoiceId)}`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        const result: ApiResponse<InvoiceDetails> = await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            result.message ?? "Unable to retrieve invoice details.",
          );
        }

        setInvoice(result.data);
        setError(null);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        const message =
          err instanceof Error
            ? err.message
            : "Unable to retrieve invoice details.";

        setError(message);
        setInvoice(null);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    if (invoiceId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void fetchInvoice();
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setError("Invalid invoice ID.");
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(false);

    return () => controller.abort();
  }, [invoiceId, refreshKey]);

  return {
    invoice,
    loading,
    error,
    refresh,
  };
}
