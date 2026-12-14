"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  StockAdjustmentStatus,
  useStockAdjustments,
} from "@/hooks/use-stock-adjustments";

const PAGE_SIZE = 20;

const STATUS_FILTERS: { value: StockAdjustmentStatus | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "DRAFT", label: "Draft" },
  { value: "POSTED", label: "Posted" },
  { value: "CANCELLED", label: "Cancelled" },
];

function getStatusClass(status: StockAdjustmentStatus) {
  switch (status) {
    case "DRAFT":
      return "bg-amber-500/10 text-amber-700 dark:text-amber-400";
    case "POSTED":
      return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
    case "CANCELLED":
      return "bg-muted text-muted-foreground";
    default:
      return "bg-muted text-muted-foreground";
  }
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

/* -------------------------------------------------------------------------- */
/* Shared bits                                                                */
/* -------------------------------------------------------------------------- */

function Icon({
  children,
  className = "size-4",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

function Banner({
  tone,
  children,
}: {
  tone: "error" | "success";
  children: ReactNode;
}) {
  const styles =
    tone === "error"
      ? "border-destructive/30 bg-destructive/5 text-destructive"
      : "border-emerald-600/25 bg-emerald-600/5 text-emerald-700 dark:text-emerald-400";

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${styles}`}
    >
      <Icon className="mt-0.5 size-4 shrink-0">
        <circle cx="12" cy="12" r="9" />
        {tone === "error" ? (
          <path d="M12 8v5M12 16.5v.01" />
        ) : (
          <path d="m8.5 12.5 2.5 2.5 4.5-5" />
        )}
      </Icon>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

function StatusBadge({ status }: { status: StockAdjustmentStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium capitalize ${getStatusClass(status)}`}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {String(status).toLowerCase()}
    </span>
  );
}

function Modal({
  title,
  description,
  onClose,
  children,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border bg-background shadow-xl sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            {description && (
              <p className="mt-1 text-sm text-muted-foreground">
                {description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-m-1.5 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Icon>
              <path d="M6 6l12 12M18 6 6 18" />
            </Icon>
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

const inputClass =
  "w-full rounded-md border bg-background px-3 py-2 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/25 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:cursor-not-allowed disabled:opacity-50";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function StockAdjustmentsPage() {
  const {
    adjustments,
    total,
    loading,
    submitting,
    error,
    successMessage,
    fetchAdjustments,
    createAdjustment,
  } = useStockAdjustments();

  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [status, setStatus] = useState<StockAdjustmentStatus | "">("");
  const [page, setPage] = useState(0);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const rangeStart = total === 0 ? 0 : page * PAGE_SIZE + 1;
  const rangeEnd = Math.min(total, page * PAGE_SIZE + adjustments.length);
  const hasFilters = !!activeSearch || !!status;

  async function loadAdjustments(
    nextPage: number,
    nextStatus: StockAdjustmentStatus | "",
    nextSearch: string,
  ) {
    await fetchAdjustments({
      status: nextStatus || undefined,
      search: nextSearch.trim() || undefined,
      limit: PAGE_SIZE,
      offset: nextPage * PAGE_SIZE,
    });
  }

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextSearch = searchInput.trim();

    setActiveSearch(nextSearch);
    setPage(0);

    await loadAdjustments(0, status, nextSearch);
  }

  async function handleClearSearch() {
    setSearchInput("");
    setActiveSearch("");
    setPage(0);

    await loadAdjustments(0, status, "");
  }

  async function handleStatusChange(value: string) {
    const nextStatus = value as StockAdjustmentStatus | "";

    setStatus(nextStatus);
    setPage(0);

    await loadAdjustments(0, nextStatus, activeSearch);
  }

  async function handlePageChange(nextPage: number) {
    if (nextPage < 0 || nextPage >= totalPages) return;

    setPage(nextPage);
    await loadAdjustments(nextPage, status, activeSearch);
  }

  function handleCloseForm() {
    if (submitting) return;

    setShowCreateForm(false);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!reason.trim()) return;

    const result = await createAdjustment({
      reason: reason.trim(),
      notes: notes.trim() || null,
    });

    if (result.success) {
      setReason("");
      setNotes("");
      setShowCreateForm(false);
      setPage(0);

      await loadAdjustments(0, status, activeSearch);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-8">
      {/* HEADER */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Stock adjustments
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
            Review and manage corrections to your inventory stock levels.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm(true)}
          className={primaryButton}
        >
          <Icon>
            <path d="M12 5v14M5 12h14" />
          </Icon>
          Create adjustment
        </button>
      </header>

      {error && <Banner tone="error">{error}</Banner>}
      {successMessage && <Banner tone="success">{successMessage}</Banner>}

      {/* RECORDS */}
      <section className="overflow-hidden rounded-xl border bg-card">
        {/* toolbar */}
        <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
          <form
            onSubmit={handleSearch}
            className="flex w-full gap-2 lg:max-w-md"
          >
            <div className="relative min-w-0 flex-1">
              <Icon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </Icon>
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by adjustment number"
                aria-label="Search adjustment number"
                className={`${inputClass} pl-9 ${activeSearch ? "pr-9" : ""}`}
              />
              {activeSearch && (
                <button
                  type="button"
                  onClick={() => void handleClearSearch()}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  <Icon className="size-3.5">
                    <path d="M6 6l12 12M18 6 6 18" />
                  </Icon>
                </button>
              )}
            </div>

            <button type="submit" disabled={loading} className={secondaryButton}>
              Search
            </button>
          </form>

          <div
            role="tablist"
            aria-label="Filter by adjustment status"
            className="inline-flex self-start rounded-lg bg-muted p-1"
          >
            {STATUS_FILTERS.map((filter) => (
              <button
                key={filter.value || "all"}
                type="button"
                role="tab"
                aria-selected={status === filter.value}
                disabled={loading}
                onClick={() => void handleStatusChange(filter.value)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:cursor-not-allowed ${
                  status === filter.value
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {/* summary line */}
        <div className="flex items-center justify-between border-b bg-muted/30 px-4 py-2.5">
          <h2 className="text-sm font-semibold">Adjustment records</h2>
          <p className="text-sm text-muted-foreground">
            {total} record{total === 1 ? "" : "s"}
          </p>
        </div>

        {loading ? (
          <div className="divide-y" aria-busy="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-4 px-4 py-4">
                <div className="h-4 w-32 animate-pulse rounded bg-muted" />
                <div className="h-4 flex-1 animate-pulse rounded bg-muted/70" />
                <div className="h-6 w-20 animate-pulse rounded-full bg-muted" />
              </div>
            ))}
          </div>
        ) : adjustments.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Icon className="size-6">
                <path d="M4 6h16M4 12h10M4 18h6" />
                <path d="m16 16 2 2 4-4" />
              </Icon>
            </div>
            <p className="mt-4 font-medium">
              {hasFilters
                ? "No adjustments match your filters"
                : "No stock adjustments yet"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Try a different adjustment number or status."
                : "Create a draft adjustment to correct stock levels, then post it when you are ready."}
            </p>
            {!hasFilters && (
              <button
                type="button"
                onClick={() => setShowCreateForm(true)}
                className={`${primaryButton} mt-5`}
              >
                Create adjustment
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Adjustment</th>
                    <th className="px-4 py-3 font-medium">Reason</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Created</th>
                    <th className="px-4 py-3 text-right font-medium">
                      <span className="sr-only">Action</span>
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {adjustments.map((adjustment) => (
                    <tr key={adjustment.id} className="hover:bg-muted/30">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-medium">
                        {adjustment.adjustment_number}
                      </td>

                      <td className="min-w-48 px-4 py-3">
                        <p className="font-medium">{adjustment.reason}</p>
                        {adjustment.notes && (
                          <p className="mt-0.5 max-w-xs truncate text-xs text-muted-foreground">
                            {adjustment.notes}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <StatusBadge status={adjustment.status} />
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {formatDate(adjustment.created_at)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link
                          href={`/manage-inventory/adjustments/${adjustment.id}`}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-emerald-700 hover:bg-emerald-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:text-emerald-400"
                        >
                          View details
                          <Icon className="size-3.5">
                            <path d="m9 6 6 6-6 6" />
                          </Icon>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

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
                  onClick={() => void handlePageChange(page - 1)}
                  disabled={page === 0 || loading}
                  className={secondaryButton}
                >
                  <Icon>
                    <path d="m15 6-6 6 6 6" />
                  </Icon>
                  Previous
                </button>

                <button
                  type="button"
                  onClick={() => void handlePageChange(page + 1)}
                  disabled={page + 1 >= totalPages || loading}
                  className={secondaryButton}
                >
                  Next
                  <Icon>
                    <path d="m9 6 6 6-6 6" />
                  </Icon>
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* CREATE DIALOG */}
      {showCreateForm && (
        <Modal
          title="Create stock adjustment"
          description="This creates a draft. Nothing changes in your stock until the adjustment is posted."
          onClose={handleCloseForm}
        >
          <form onSubmit={handleCreate} className="space-y-5 p-5 sm:p-6">
            <div className="space-y-1.5">
              <label
                htmlFor="adjustment-reason"
                className="text-sm font-medium"
              >
                Adjustment reason
              </label>

              <input
                id="adjustment-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                maxLength={200}
                required
                autoFocus
                placeholder="e.g. Monthly stock count correction"
                className={inputClass}
              />
              <p className="text-right text-xs tabular-nums text-muted-foreground">
                {reason.length}/200
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="adjustment-notes"
                className="text-sm font-medium"
              >
                Notes{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </label>

              <textarea
                id="adjustment-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={3}
                maxLength={1000}
                placeholder="Add any extra information..."
                className={`${inputClass} resize-none`}
              />
              <p className="text-right text-xs tabular-nums text-muted-foreground">
                {notes.length}/1000
              </p>
            </div>

            <div className="flex flex-col-reverse gap-2 border-t pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={handleCloseForm}
                disabled={submitting}
                className={secondaryButton}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={submitting || !reason.trim()}
                className={primaryButton}
              >
                {submitting ? "Creating..." : "Create draft"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}