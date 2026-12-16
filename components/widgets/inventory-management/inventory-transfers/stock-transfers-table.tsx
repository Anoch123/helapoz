
"use client";

import Link from "next/link";
import type { FormEvent } from "react";

import type {
  StockTransferListItem,
  StockTransferStatus,
} from "@/hooks/use-stock-transfers";

import { IconSVG } from "@/components/widgets/layouts/page-kit";
import {
  inputClass,
  PAGE_SIZE,
  secondaryButton,
} from "@/lib/constants/helper-constants";
import {
  formatDate,
  getStatusClass,
} from "@/lib/utils/helper-functions";
import {
  STATUS_LABELS,
  STATUS_OPTIONS,
} from "@/lib/types/helper.type";
import { Input } from "@/components/ui/input";

type Props = {
  transfers: StockTransferListItem[];
  total: number;
  loading: boolean;
  activeLocationId: string;
  activeLocationName: string;
  searchInput: string;
  activeSearch: string;
  status: StockTransferStatus | "";
  page: number;
  onSearchInputChange: (value: string) => void;
  onSearch: (event: FormEvent<HTMLFormElement>) => void;
  onClearSearch: () => void;
  onStatusChange: (value: string) => void;
  onPageChange: (page: number) => void;
  onCreate: () => void;
};

export function StockTransfersTable({
  transfers,
  total,
  loading,
  activeLocationId,
  activeLocationName,
  searchInput,
  activeSearch,
  status,
  page,
  onSearchInputChange,
  onSearch,
  onClearSearch,
  onStatusChange,
  onPageChange,
  onCreate,
}: Props) {
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const rangeStart = total === 0 ? 0 : page * PAGE_SIZE + 1;
  const rangeEnd = Math.min(total, page * PAGE_SIZE + transfers.length);
  const hasFilters = Boolean(activeSearch || status);

  const statusTabs: {
    value: StockTransferStatus | "";
    label: string;
  }[] = [
    { value: "", label: "All" },
    ...STATUS_OPTIONS.map((value) => ({
      value,
      label: STATUS_LABELS[value],
    })),
  ];

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    onSearch(event);
  }

  return (
    <section className="overflow-hidden rounded-xl border bg-card">
      {/* TOOLBAR */}
      <div className="flex flex-col gap-3 border-b p-4 xl:flex-row xl:items-center xl:justify-between">
        <form
          onSubmit={handleSearchSubmit}
          className="flex w-full gap-2 xl:max-w-md"
        >
          <div className="relative min-w-0 flex-1">
            <IconSVG className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </IconSVG>

            <Input
              value={searchInput}
              onChange={(event) =>
                onSearchInputChange(event.target.value)
              }
              placeholder="Search by transfer number"
              aria-label="Search transfer number"
              maxLength={100}
              disabled={!activeLocationId}
              className={`${inputClass} pl-9 ${activeSearch ? "pr-9" : ""}`}
            />

            {activeSearch && (
              <button
                type="button"
                onClick={onClearSearch}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <IconSVG className="size-3.5">
                  <path d="M6 6l12 12M18 6 6 18" />
                </IconSVG>
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !activeLocationId}
            className={secondaryButton}
          >
            Search
          </button>
        </form>

        {/* STATUS FILTERS */}
        <div className="max-w-full overflow-x-auto">
          <div
            role="tablist"
            aria-label="Filter by transfer status"
            className="inline-flex rounded-lg bg-muted p-1"
          >
            {statusTabs.map((tab) => (
              <button
                key={tab.value || "all"}
                type="button"
                role="tab"
                aria-selected={status === tab.value}
                disabled={!activeLocationId}
                onClick={() => onStatusChange(tab.value)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:cursor-not-allowed ${
                  status === tab.value
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* SUMMARY */}
      <div className="flex items-center justify-between border-b bg-muted/30 px-4 py-2.5">
        <h2 className="text-sm font-semibold">Transfer records</h2>

        <p className="text-sm text-muted-foreground">
          {total} record{total === 1 ? "" : "s"}
        </p>
      </div>

      {/* NO LOCATION */}
      {!activeLocationId ? (
        <div className="px-6 py-16 text-center">
          <p className="font-medium">No location selected</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Select an active inventory location to view its transfers.
          </p>
        </div>
      ) : loading ? (
        /* LOADING */
        <div className="divide-y" aria-busy="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-4">
              <div className="h-4 w-28 animate-pulse rounded bg-muted" />
              <div className="h-6 w-20 animate-pulse rounded-full bg-muted" />
              <div className="h-4 flex-1 animate-pulse rounded bg-muted/70" />
              <div className="h-6 w-20 animate-pulse rounded-full bg-muted" />
            </div>
          ))}
        </div>
      ) : transfers.length === 0 ? (
        /* EMPTY STATE */
        <div className="flex flex-col items-center px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <IconSVG className="size-6">
              <path d="M4 8h14" />
              <path d="m14 4 4 4-4 4" />
              <path d="M20 16H6" />
              <path d="m10 12-4 4 4 4" />
            </IconSVG>
          </div>

          <p className="mt-4 font-medium">
            {hasFilters ? "No transfers match your filters" : "No transfers yet"}
          </p>

          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {hasFilters
              ? "Try a different transfer number or status."
              : `No incoming or outgoing transfers found for ${activeLocationName}.`}
          </p>

          {!hasFilters && (
            <button
              type="button"
              onClick={onCreate}
              className="mt-5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Create transfer
            </button>
          )}
        </div>
      ) : (
        <>
          {/* TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Transfer</th>
                  <th className="px-4 py-3 font-medium">Direction</th>
                  <th className="px-4 py-3 font-medium">Route</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 text-right font-medium">
                    <span className="sr-only">Action</span>
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {transfers.map((transfer) => {
                  const direction =
                    transfer.source_location_id === activeLocationId
                      ? "OUTGOING"
                      : transfer.destination_location_id === activeLocationId
                        ? "INCOMING"
                        : "OTHER";

                  return (
                    <tr key={transfer.id} className="hover:bg-muted/30">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-medium">
                        {transfer.transfer_number}
                      </td>

                      <td className="px-4 py-3">
                        {direction === "OUTGOING" ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-orange-500/10 px-2 py-1 text-xs font-medium text-orange-700 dark:text-orange-400">
                            <IconSVG className="size-3.5">
                              <path d="M7 17 17 7" />
                              <path d="M8 7h9v9" />
                            </IconSVG>
                            Outgoing
                          </span>
                        ) : direction === "INCOMING" ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-blue-500/10 px-2 py-1 text-xs font-medium text-blue-700 dark:text-blue-400">
                            <IconSVG className="size-3.5">
                              <path d="M17 7 7 17" />
                              <path d="M16 17H7V8" />
                            </IconSVG>
                            Incoming
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      <td className="min-w-64 px-4 py-3">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span
                            className={
                              transfer.source_location_id === activeLocationId
                                ? "font-semibold"
                                : ""
                            }
                          >
                            {transfer.sourceLocation?.name ?? "Unavailable"}
                          </span>

                          <IconSVG className="size-3.5 shrink-0 text-muted-foreground">
                            <path d="M5 12h14" />
                            <path d="m13 6 6 6-6 6" />
                          </IconSVG>

                          <span
                            className={
                              transfer.destination_location_id === activeLocationId
                                ? "font-semibold"
                                : ""
                            }
                          >
                            {transfer.destinationLocation?.name ?? "Unavailable"}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${getStatusClass(transfer.status)}`}
                        >
                          <span
                            className="size-1.5 rounded-full bg-current"
                            aria-hidden="true"
                          />
                          {STATUS_LABELS[transfer.status] ?? transfer.status}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {formatDate(transfer.created_at)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link
                          href={`/manage-inventory/transfers/${transfer.id}`}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-emerald-700 hover:bg-emerald-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:text-emerald-400"
                        >
                          View details
                          <IconSVG className="size-3.5">
                            <path d="m9 6 6 6-6 6" />
                          </IconSVG>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          <div className="flex flex-col gap-3 border-t p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Showing{" "}
              <span className="font-medium tabular-nums text-foreground">
                {rangeStart}–{rangeEnd}
              </span>{" "}
              of <span className="tabular-nums">{total}</span> · Page{" "}
              {page + 1} of {totalPages}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onPageChange(page - 1)}
                disabled={page === 0 || loading}
                className={secondaryButton}
              >
                <IconSVG>
                  <path d="m15 6-6 6 6 6" />
                </IconSVG>
                Previous
              </button>

              <button
                type="button"
                onClick={() => onPageChange(page + 1)}
                disabled={page + 1 >= totalPages || loading}
                className={secondaryButton}
              >
                Next
                <IconSVG>
                  <path d="m9 6 6 6-6 6" />
                </IconSVG>
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
