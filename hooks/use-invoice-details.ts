
"use client";

import { useCallback, useEffect, useState } from "react";

export interface InvoiceDetailItem {
  id: string;
  invoice_id: string;
  item_type: string;
  description: string;
  quantity: number;
  unit_price: number;
  line_total: number | null;
  created_at: string;
}

export interface InvoiceDetailPayment {
  id: string;
  invoice_id: string;
  shop_id: string;
  amount: number;
  payment_method: "BANK_TRANSFER" | "CASH" | "OTHER";
  status: "PENDING" | "CONFIRMED" | "REJECTED" | "REFUNDED";
  transaction_reference: string | null;
  payment_date: string | null;
  notes: string | null;
  confirmed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface InvoiceDetails {
  id: string;
  invoice_number: string;
  shop_id: string;
  subscription_id: string | null;
  invoice_type:
    | "SUBSCRIPTION"
    | "ADDITIONAL_USERS"
    | "ADJUSTMENT"
    | "ADD_ON_PURCHASE";
  status:
    | "DRAFT"
    | "PENDING"
    | "PARTIALLY_PAID"
    | "PAID"
    | "OVERDUE"
    | "VOID";
  billing_period_start: string | null;
  billing_period_end: string | null;
  subtotal: number;
  discount: number;
  total: number;
  currency: string;
  issued_at: string | null;
  due_at: string | null;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  items: InvoiceDetailItem[];
  payments: InvoiceDetailPayment[];
}

interface ApiResponse {
  success: boolean;
  message?: string;
  code?: string;
  data?: InvoiceDetails;
}

export function useInvoiceDetails(invoiceId: string) {
  const [invoice, setInvoice] = useState<InvoiceDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchInvoice() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/invoices/${encodeURIComponent(invoiceId)}`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        const result = (await response.json()) as ApiResponse;

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            result.message ?? "Unable to retrieve invoice details.",
          );
        }

        setInvoice(result.data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to retrieve invoice details.",
        );
        setInvoice(null);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    if (invoiceId) {
      void fetchInvoice();
    } else {
      setError("Invalid invoice ID.");
      setLoading(false);
    }

    return () => controller.abort();
  }, [invoiceId, refreshKey]);

  return {
    invoice,
    loading,
    error,
    refresh,
  };
}
