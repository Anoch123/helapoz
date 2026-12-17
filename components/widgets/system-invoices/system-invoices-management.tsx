
"use client";

import { ReceiptText } from "lucide-react";

import {
  PageContainer,
  PageHeader,
  Panel,
} from "@/components/widgets/layouts/page-kit";
import { SystemInvoicesFilters } from "./system-invoices-filters";
import { SystemInvoicesList } from "./system-invoices-list";
import { useSystemInvoices } from "@/hooks/use-system-invoices";

export function SystemInvoicesManagement() {
  const {
    invoices,
    total,
    page,
    totalPages,
    filters,
    loading,
    error,
    updateFilters,
    clearFilters,
    goToPage,
  } = useSystemInvoices();

  const isFiltered =
    Boolean(filters.search.trim()) ||
    filters.status !== "ALL" ||
    filters.type !== "ALL" ||
    Boolean(filters.dateFrom) ||
    Boolean(filters.dateTo);

  return (
    <PageContainer>
      <PageHeader
        icon={ReceiptText}
        title="Invoices"
        description="View your shop invoices, subscription charges and payment history."
      />

      <Panel
        title="Invoice List"
        description={
          loading || error
            ? "Search and view your invoices."
            : `${total} ${total === 1 ? "invoice" : "invoices"}`
        }
      >
        <SystemInvoicesFilters
          filters={filters}
          onFiltersChange={updateFilters}
          onClearFilters={clearFilters}
        />

        <SystemInvoicesList
          invoices={invoices}
          loading={loading}
          error={error}
          isFiltered={isFiltered}
          onClearFilters={clearFilters}
          page={page}
          totalPages={totalPages}
          onPageChange={goToPage}
        />
      </Panel>
    </PageContainer>
  );
}
