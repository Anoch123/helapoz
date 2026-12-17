
"use client";

import { DEFAULT_FILTERS } from "@/lib/constants/helper-constants";
import { ApiResponse, SystemInvoiceFilters, SystemInvoiceListData, SystemInvoices, UseSystemInvoicesOptions } from "@/lib/types/helper.type";
import { useCallback, useEffect, useState } from "react";

export function useSystemInvoices(options: UseSystemInvoicesOptions = {}) {
  const pageSize = options.pageSize ?? 10;

  const [invoices, setInvoices] = useState<SystemInvoices[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(options.initialPage ?? 1);
  const [totalPages, setTotalPages] = useState(0);

  const [filters, setFilters] = useState<SystemInvoiceFilters>({
    ...DEFAULT_FILTERS,
    ...options.initialFilters,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  const updateFilters = useCallback(
    (updates: Partial<SystemInvoiceFilters>) => {
      setFilters((current) => ({
        ...current,
        ...updates,
      }));

      setPage(1);
    },
    [],
  );

  const clearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  }, []);

  const goToPage = useCallback((nextPage: number) => {
    setPage(Math.max(1, nextPage));
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchInvoices() {
      try {
        setLoading(true);
        setError(null);

        const params = new URLSearchParams({
          page: String(page),
          pageSize: String(pageSize),
        });

        if (filters.search.trim()) {
          params.set("search", filters.search.trim());
        }

        if (filters.status !== "ALL") {
          params.set("status", filters.status);
        }

        if (filters.type !== "ALL") {
          params.set("type", filters.type);
        }

        if (filters.dateFrom) {
          params.set("dateFrom", filters.dateFrom);
        }

        if (filters.dateTo) {
          params.set("dateTo", filters.dateTo);
        }

        const response = await fetch(
          `/api/system-invoices?${params.toString()}`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        const result: ApiResponse<SystemInvoiceListData> =
          await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            result.message ??
              result.error?.message ??
              "Unable to retrieve invoices.",
          );
        }

        setInvoices(result.data.invoices);
        setTotal(result.data.total);
        setPage(result.data.page);
        setTotalPages(result.data.totalPages);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setInvoices([]);
        setTotal(0);
        setTotalPages(0);

        setError(
          err instanceof Error
            ? err.message
            : "Unable to retrieve invoices.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchInvoices();

    return () => {
      controller.abort();
    };
  }, [page, pageSize, filters, refreshKey]);

  return {
    invoices,
    total,
    page,
    pageSize,
    totalPages,
    filters,
    loading,
    error,
    updateFilters,
    clearFilters,
    goToPage,
    refresh,
  };
}
