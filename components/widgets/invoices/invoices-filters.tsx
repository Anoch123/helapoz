
"use client";

import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type {
  InvoiceFilters,
  InvoiceStatus,
  InvoiceType,
} from "@/hooks/use-invoices";

type InvoicesFiltersProps = {
  filters: InvoiceFilters;
  onFiltersChange: (updates: Partial<InvoiceFilters>) => void;
  onClearFilters: () => void;
};

export function InvoicesFilters({
  filters,
  onFiltersChange,
}: InvoicesFiltersProps) {
  return (
    <div className="flex flex-col gap-3 border-b p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <div className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            aria-label="Search invoices"
            placeholder="Search invoice number..."
            value={filters.search}
            onChange={(event) =>
              onFiltersChange({ search: event.target.value })
            }
            className="pl-9"
          />
        </div>

        <Select
          value={filters.status}
          onValueChange={(value) =>
            onFiltersChange({
              status: value as InvoiceStatus | "ALL",
            })
          }
        >
          <SelectTrigger
            aria-label="Filter invoices by status"
            className="w-full sm:w-[180px]"
          >
            <SelectValue placeholder="Invoice status" />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="ALL">All Statuses</SelectItem>
            <SelectItem value="DRAFT">Draft</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="PARTIALLY_PAID">Partially Paid</SelectItem>
            <SelectItem value="PAID">Paid</SelectItem>
            <SelectItem value="OVERDUE">Overdue</SelectItem>
            <SelectItem value="VOID">Void</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filters.type}
          onValueChange={(value) =>
            onFiltersChange({
              type: value as InvoiceType | "ALL",
            })
          }
        >
          <SelectTrigger
            aria-label="Filter invoices by type"
            className="w-full sm:w-[200px]"
          >
            <SelectValue placeholder="Invoice type" />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="ALL">All Types</SelectItem>
            <SelectItem value="SUBSCRIPTION">Subscription</SelectItem>
            <SelectItem value="ADDITIONAL_USERS">Additional Users</SelectItem>
            <SelectItem value="ADJUSTMENT">Adjustment</SelectItem>
            <SelectItem value="ADD_ON_PURCHASE">Add-on Purchase</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label
            htmlFor="invoice-date-from"
            className="text-xs text-muted-foreground"
          >
            Issued From
          </label>

          <Input
            id="invoice-date-from"
            type="date"
            value={filters.dateFrom}
            onChange={(event) =>
              onFiltersChange({ dateFrom: event.target.value })
            }
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="invoice-date-to"
            className="text-xs text-muted-foreground"
          >
            Issued To
          </label>

          <Input
            id="invoice-date-to"
            type="date"
            value={filters.dateTo}
            onChange={(event) =>
              onFiltersChange({ dateTo: event.target.value })
            }
          />
        </div>
      </div>
    </div>
  );
}
