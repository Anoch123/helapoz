
"use client";

import { ReceiptText } from "lucide-react";

import { useInvoices } from "@/hooks/use-invoices";


import {
  PageContainer,
  PageHeader,
  Panel,
} from "@/components/widgets/layouts/page-kit";
import { InvoicesFilters } from "./invoices-filters";
import { InvoicesList } from "./invoices-list";

export function InvoicesManagement() {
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
  } = useInvoices();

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
        <InvoicesFilters
          filters={filters}
          onFiltersChange={updateFilters}
          onClearFilters={clearFilters}
        />

        <InvoicesList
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
