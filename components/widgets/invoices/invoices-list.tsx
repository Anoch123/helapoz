
"use client";

import { AlertTriangle, ReceiptText } from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  EmptyState,
  LoadingState,
} from "@/components/widgets/layouts/page-kit";

import type { Invoice } from "@/hooks/use-invoices";
import { InvoicesTable } from "./invoices-table";
import { InvoicesCardList } from "./invoices-card-list";


type InvoicesListProps = {
  invoices: Invoice[];
  loading: boolean;
  error?: string | null;
  isFiltered: boolean;
  onClearFilters: () => void;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
};

export function InvoicesList({
  invoices,
  loading,
  error,
  isFiltered,
  onClearFilters,
  page,
  totalPages,
  onPageChange,
}: InvoicesListProps) {
  if (loading) {
    return <LoadingState label="Loading invoices..." />;
  }

  if (error) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Couldn't load invoices"
        description={error}
        action={
          <Button
            variant="outline"
            onClick={() => window.location.reload()}
          >
            Retry
          </Button>
        }
      />
    );
  }

  if (invoices.length === 0) {
    return (
      <EmptyState
        icon={ReceiptText}
        title="No invoices found"
        description={
          isFiltered
            ? "No invoices match your search or filters."
            : "There are no invoices available for this shop yet."
        }
        action={
          isFiltered ? (
            <Button variant="outline" onClick={onClearFilters}>
              Clear Filters
            </Button>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <InvoicesTable invoices={invoices} />
      <InvoicesCardList invoices={invoices} />

      {totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t p-4 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </p>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              Previous
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
