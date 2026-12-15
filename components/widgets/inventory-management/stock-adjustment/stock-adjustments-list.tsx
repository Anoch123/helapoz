"use client";

import Link from "next/link";
import type { FormEvent } from "react";

import {
  inputClass,
  PAGE_SIZE,
  STATUS_FILTERS,
} from "@/lib/constants/helper-constants";

import { IconSVG } from "@/components/widgets/layouts/page-kit";
import { StockAdjustmentStatus } from "@/lib/types/helper.type";
import { getStatusClass } from "@/lib/utils/helper-functions";
import { Input } from "@/components/ui/input";
import { PageSkeleton } from "../../layouts/page-skeleton";

type Adjustment = {
  id: string;
  adjustment_number: string;
  reason: string;
  notes: string | null;
  status: StockAdjustmentStatus;
  created_at: string;
};

type Props = {
  adjustments: Adjustment[];
  total: number;
  loading: boolean;
  searchInput: string;
  activeSearch: string;
  status: StockAdjustmentStatus | "";
  page: number;
  onCreateClick: () => void;
  onSearchInputChange: (value: string) => void;
  onSearch: (value: string) => void;
  onClearSearch: () => void;
  onStatusChange: (value: StockAdjustmentStatus | "") => void;
  onPageChange: (page: number) => void;
};

// Groups consecutive records by month, keeping the order the API returned
function groupByMonth(items: Adjustment[]) {
  const groups: { label: string; items: Adjustment[] }[] = [];

  for (const item of items) {
    const label = new Date(item.created_at).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
    const last = groups[groups.length - 1];

    if (last?.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }

  return groups;
}

const pagerClass =
  "inline-flex size-9 items-center justify-center rounded-full border bg-card transition hover:bg-muted disabled:pointer-events-none disabled:opacity-40";

export default function StockAdjustmentsList({
  adjustments,
  total,
  loading,
  searchInput,
  activeSearch,
  status,
  page,
  onCreateClick,
  onSearchInputChange,
  onSearch,
  onClearSearch,
  onStatusChange,
  onPageChange,
}: Props) {
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const rangeStart = total === 0 ? 0 : page * PAGE_SIZE + 1;
  const rangeEnd = Math.min(total, page * PAGE_SIZE + adjustments.length);
  const hasFilters = !!activeSearch || !!status;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(searchInput);
  }

  return (
    <section className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col-reverse gap-4 border-b md:flex-row md:items-end md:justify-between">
        <div
          role="tablist"
          aria-label="Filter by adjustment status"
          className="-mb-px flex gap-6 overflow-x-auto"
        >
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value || "all"}
              type="button"
              role="tab"
              aria-selected={status === filter.value}
              disabled={loading}
              onClick={() =>
                onStatusChange(filter.value as StockAdjustmentStatus | "")
              }
              className={`whitespace-nowrap border-b-2 pb-3 text-sm font-medium transition disabled:opacity-50 ${
                status === filter.value
                  ? "border-emerald-600 text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="relative w-full md:mb-2 md:w-72"
        >
          <IconSVG className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </IconSVG>

          <Input
            value={searchInput}
            onChange={(event) => onSearchInputChange(event.target.value)}
            placeholder="Adjustment number, then Enter"
            aria-label="Search adjustment number"
            enterKeyHint="search"
            className={`${inputClass} pl-9 pr-9`}
          />

          {(searchInput || activeSearch) && (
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
        </form>
      </div>

      {/* Records */}
      {loading ? (
        <PageSkeleton />
      ) : adjustments.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed px-6 py-20 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
            <IconSVG className="size-7">
              <path d="M4 6h16M4 12h10M4 18h6" />
              <path d="m16 16 2 2 4-4" />
            </IconSVG>
          </div>

          <p className="mt-4 font-medium">
            {hasFilters
              ? "No adjustments match your filters"
              : "No stock adjustments yet"}
          </p>

          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {hasFilters
              ? "Try a different adjustment number or status."
              : "Create a draft to correct stock levels, then post it when you are ready."}
          </p>

          {!hasFilters && (
            <button
              type="button"
              onClick={onCreateClick}
              className="mt-5 inline-flex items-center justify-center rounded-full bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            >
              New adjustment
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="space-y-6">
            {groupByMonth(adjustments).map((group) => (
              <div key={`${group.label}-${group.items[0].id}`}>
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.label}
                </h2>

                <ul className="space-y-2">
                  {group.items.map((adjustment) => {
                    const created = new Date(adjustment.created_at);

                    return (
                      <li key={adjustment.id}>
                        <Link
                          href={`/manage-inventory/adjustments/${adjustment.id}`}
                          className="group flex items-center gap-3 rounded-xl border bg-card p-3 transition hover:border-emerald-600/50 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 sm:gap-4"
                        >
                          <time
                            dateTime={adjustment.created_at}
                            className="flex size-14 shrink-0 flex-col items-center justify-center rounded-lg bg-muted"
                          >
                            <span className="text-lg font-semibold leading-none tabular-nums">
                              {created.getDate()}
                            </span>
                            <span className="mt-1 text-[11px] uppercase text-muted-foreground">
                              {created.toLocaleDateString("en-US", {
                                weekday: "short",
                              })}
                            </span>
                          </time>

                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">
                              {adjustment.reason}
                            </p>
                            <p className="mt-1 truncate text-xs text-muted-foreground">
                              <span className="font-mono">
                                {adjustment.adjustment_number}
                              </span>
                              {adjustment.notes && ` · ${adjustment.notes}`}
                            </p>
                          </div>

                          <span
                            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium capitalize ${getStatusClass(adjustment.status)}`}
                          >
                            <span
                              className="size-1.5 rounded-full bg-current"
                              aria-hidden="true"
                            />
                            {String(adjustment.status).toLowerCase()}
                          </span>

                          <IconSVG className="hidden size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-emerald-600 sm:block">
                            <path d="m9 6 6 6-6 6" />
                          </IconSVG>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium tabular-nums text-foreground">
                {rangeStart}–{rangeEnd}
              </span>{" "}
              of <span className="tabular-nums">{total}</span>
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onPageChange(page - 1)}
                disabled={page === 0}
                aria-label="Previous page"
                className={pagerClass}
              >
                <IconSVG>
                  <path d="m15 6-6 6 6 6" />
                </IconSVG>
              </button>

              <span className="text-sm tabular-nums text-muted-foreground">
                {page + 1} / {totalPages}
              </span>

              <button
                type="button"
                onClick={() => onPageChange(page + 1)}
                disabled={page + 1 >= totalPages}
                aria-label="Next page"
                className={pagerClass}
              >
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
