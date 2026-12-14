"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";

import { useCurrentUser } from "@/hooks/use-current-user";

import {
  StockTransferStatus,
  useStockTransfers,
  useStockTransferOptions,
} from "@/hooks/use-stock-transfers";

const PAGE_SIZE = 20;

const STATUS_LABELS: Record<StockTransferStatus, string> = {
  DRAFT: "Draft",
  IN_TRANSIT: "In Transit",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

const STATUS_OPTIONS = Object.keys(STATUS_LABELS) as StockTransferStatus[];

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

function getStatusClass(status: StockTransferStatus) {
  switch (status) {
    case "DRAFT":
      return "bg-amber-500/10 text-amber-700 dark:text-amber-400";
    case "IN_TRANSIT":
      return "bg-blue-500/10 text-blue-700 dark:text-blue-400";
    case "COMPLETED":
      return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
    case "CANCELLED":
      return "bg-muted text-muted-foreground";
    default:
      return "bg-muted text-muted-foreground";
  }
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date);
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
  title,
  children,
}: {
  tone: "error" | "success" | "warning";
  title?: string;
  children: ReactNode;
}) {
  const styles = {
    error: "border-destructive/30 bg-destructive/5 text-destructive",
    success:
      "border-emerald-600/25 bg-emerald-600/5 text-emerald-700 dark:text-emerald-400",
    warning:
      "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  }[tone];

  return (
    <div
      role={tone === "success" ? "status" : "alert"}
      className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${styles}`}
    >
      <Icon className="mt-0.5 size-4 shrink-0">
        <circle cx="12" cy="12" r="9" />
        {tone === "success" ? (
          <path d="m8.5 12.5 2.5 2.5 4.5-5" />
        ) : (
          <path d="M12 8v5M12 16.5v.01" />
        )}
      </Icon>
      <div className="min-w-0 flex-1 space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        {children}
      </div>
    </div>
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

export default function StockTransfersPage() {
  const currentUser = useCurrentUser();
  const activeLocation = currentUser.activeInventoryLocation ?? null;
  const activeLocationId = activeLocation?.id ?? "";

  const {
    transfers,
    total,
    loading,
    submitting,
    error,
    successMessage,
    fetchTransfers,
    createTransfer,
  } = useStockTransfers();

  const {
    locations,
    loading: optionsLoading,
    error: optionsError,
  } = useStockTransferOptions();

  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [status, setStatus] = useState<StockTransferStatus | "">("");
  const [page, setPage] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [sourceLocationId, setSourceLocationId] = useState("");
  const [destinationLocationId, setDestinationLocationId] = useState("");
  const [notes, setNotes] = useState("");

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const rangeStart = total === 0 ? 0 : page * PAGE_SIZE + 1;
  const rangeEnd = Math.min(total, page * PAGE_SIZE + transfers.length);
  const hasFilters = !!activeSearch || !!status;

  const fetchRef = useRef(fetchTransfers);

  useEffect(() => {
    fetchRef.current = fetchTransfers;
  });

  // Keep the source location synchronized with the top-bar selection.
  useEffect(() => {
    if (!activeLocationId) {
      setSourceLocationId("");
      return;
    }

    setSourceLocationId(activeLocationId);

    // A previous destination cannot also be the new source.
    setDestinationLocationId((current) =>
      current === activeLocationId ? "" : current,
    );

    setPage(0);
  }, [activeLocationId]);

  // Show transfers where the selected location is either source or destination.
  useEffect(() => {
    if (!activeLocationId) return;

    void fetchRef.current({
      locationId: activeLocationId,
      status: status || undefined,
      search: activeSearch || undefined,
      limit: PAGE_SIZE,
      offset: page * PAGE_SIZE,
    });
  }, [activeLocationId, page, status, activeSearch, reloadKey]);

  useEffect(() => {
    if (!loading && page > totalPages - 1) {
      setPage(totalPages - 1);
    }
  }, [loading, page, totalPages]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActiveSearch(searchInput.trim());
    setPage(0);
  }

  function handleClearSearch() {
    setSearchInput("");
    setActiveSearch("");
    setPage(0);
  }

  function handleStatusChange(value: string) {
    setStatus(value as StockTransferStatus | "");
    setPage(0);
  }

  function handlePageChange(nextPage: number) {
    if (nextPage < 0 || nextPage >= totalPages) return;
    setPage(nextPage);
  }

  function handleSourceChange(value: string) {
    setSourceLocationId(value);

    if (value === destinationLocationId) {
      setDestinationLocationId("");
    }
  }

  function handleCloseForm() {
    if (submitting) return;

    setShowCreateForm(false);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      !sourceLocationId ||
      !destinationLocationId ||
      sourceLocationId === destinationLocationId
    ) {
      return;
    }

    const result = await createTransfer({
      sourceLocationId,
      destinationLocationId,
      notes: notes.trim() || null,
    });

    if (result.success) {
      setSourceLocationId(activeLocationId);
      setDestinationLocationId("");
      setNotes("");
      setShowCreateForm(false);
      setPage(0);
      setReloadKey((current) => current + 1);
    }
  }

  const sourceIsDifferentFromActive =
    Boolean(activeLocationId) &&
    Boolean(sourceLocationId) &&
    sourceLocationId !== activeLocationId;

  const statusTabs: { value: StockTransferStatus | ""; label: string }[] = [
    { value: "", label: "All" },
    ...STATUS_OPTIONS.map((value) => ({
      value,
      label: STATUS_LABELS[value],
    })),
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-8">
      {/* HEADER */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Stock transfers
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
            Move inventory between your shop&apos;s active locations.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm(true)}
          disabled={!activeLocationId}
          className={primaryButton}
        >
          <Icon>
            <path d="M12 5v14M5 12h14" />
          </Icon>
          Create transfer
        </button>
      </header>

      {/* SELECTED LOCATION */}
      {activeLocation ? (
        <section
          aria-label="Your selected location"
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-green-500 p-6 text-white shadow-lg ring-1 ring-emerald-400/40"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:22px_22px]"
          />

          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium ring-1 ring-white/25 backdrop-blur-md">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-lime-200 opacity-75 motion-reduce:animate-none" />
                  <span className="relative inline-flex size-2 rounded-full bg-lime-200" />
                </span>
                Currently selected
              </span>

              <h2 className="mt-3 truncate text-2xl font-semibold tracking-tight md:text-3xl">
                {activeLocation.name}
              </h2>

              <span className="mt-2 inline-block rounded-md bg-black/20 px-2 py-0.5 font-mono text-xs">
                {activeLocation.locationCode || "No code"}
              </span>
            </div>

            <p className="max-w-xs text-sm text-white/85">
              This page shows incoming and outgoing transfers involving this
              location.
            </p>
          </div>
        </section>
      ) : (
        <section className="flex items-start gap-4 rounded-2xl border border-dashed border-destructive/40 bg-destructive/5 p-6">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <Icon className="size-5">
              <path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11Z" />
              <circle cx="12" cy="10" r="2.5" />
            </Icon>
          </div>
          <div>
            <p className="font-semibold text-destructive">
              No location selected
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Select an active inventory location from the top bar before
              managing stock transfers.
            </p>
          </div>
        </section>
      )}

      {error && <Banner tone="error">{error}</Banner>}
      {successMessage && <Banner tone="success">{successMessage}</Banner>}

      {/* RECORDS */}
      <section className="overflow-hidden rounded-xl border bg-card">
        {/* toolbar */}
        <div className="flex flex-col gap-3 border-b p-4 xl:flex-row xl:items-center xl:justify-between">
          <form
            onSubmit={handleSearch}
            className="flex w-full gap-2 xl:max-w-md"
          >
            <div className="relative min-w-0 flex-1">
              <Icon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </Icon>
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by transfer number"
                aria-label="Search transfer number"
                maxLength={100}
                className={`${inputClass} pl-9 ${activeSearch ? "pr-9" : ""}`}
              />
              {activeSearch && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  <Icon className="size-3.5">
                    <path d="M6 6l12 12M18 6 6 18" />
                  </Icon>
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
                  onClick={() => handleStatusChange(tab.value)}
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

        {/* summary line */}
        <div className="flex items-center justify-between border-b bg-muted/30 px-4 py-2.5">
          <h2 className="text-sm font-semibold">Transfer records</h2>
          <p className="text-sm text-muted-foreground">
            {total} record{total === 1 ? "" : "s"}
          </p>
        </div>

        {!activeLocationId ? (
          <div className="px-6 py-16 text-center">
            <p className="font-medium">No location selected</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Select an active inventory location to view its transfers.
            </p>
          </div>
        ) : loading ? (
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
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Icon className="size-6">
                <path d="M4 8h14" />
                <path d="m14 4 4 4-4 4" />
                <path d="M20 16H6" />
                <path d="m10 12-4 4 4 4" />
              </Icon>
            </div>
            <p className="mt-4 font-medium">
              {hasFilters
                ? "No transfers match your filters"
                : "No transfers yet"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Try a different transfer number or status."
                : `No incoming or outgoing transfers found for ${
                    activeLocation?.name ?? "this location"
                  }.`}
            </p>
            {!hasFilters && (
              <button
                type="button"
                onClick={() => setShowCreateForm(true)}
                className={`${primaryButton} mt-5`}
              >
                Create transfer
              </button>
            )}
          </div>
        ) : (
          <>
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
                              <Icon className="size-3.5">
                                <path d="M7 17 17 7" />
                                <path d="M8 7h9v9" />
                              </Icon>
                              Outgoing
                            </span>
                          ) : direction === "INCOMING" ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-blue-500/10 px-2 py-1 text-xs font-medium text-blue-700 dark:text-blue-400">
                              <Icon className="size-3.5">
                                <path d="M17 7 7 17" />
                                <path d="M16 17H7V8" />
                              </Icon>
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
                            <Icon className="size-3.5 shrink-0 text-muted-foreground">
                              <path d="M5 12h14" />
                              <path d="m13 6 6 6-6 6" />
                            </Icon>
                            <span
                              className={
                                transfer.destination_location_id ===
                                activeLocationId
                                  ? "font-semibold"
                                  : ""
                              }
                            >
                              {transfer.destinationLocation?.name ??
                                "Unavailable"}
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
                            <Icon className="size-3.5">
                              <path d="m9 6 6 6-6 6" />
                            </Icon>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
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
                  onClick={() => handlePageChange(page - 1)}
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
                  onClick={() => handlePageChange(page + 1)}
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
          title="Create stock transfer"
          description="This creates a draft. You can add products before shipping it."
          onClose={handleCloseForm}
        >
          <form onSubmit={handleCreate} className="space-y-5 p-5 sm:p-6">
            {optionsError && <Banner tone="error">{optionsError}</Banner>}

            <div className="space-y-1.5">
              <label htmlFor="source-location" className="text-sm font-medium">
                From (source location)
              </label>

              <select
                id="source-location"
                value={sourceLocationId}
                onChange={(event) => handleSourceChange(event.target.value)}
                required
                disabled={optionsLoading || submitting}
                className={inputClass}
              >
                <option value="">Select source location</option>

                {locations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name}
                    {location.is_default ? " (Default)" : ""}
                  </option>
                ))}
              </select>

              {sourceIsDifferentFromActive && (
                <div className="pt-1">
                  <Banner tone="warning" title="You changed the source location.">
                    <p>
                      Your currently selected location is{" "}
                      <strong>{activeLocation?.name}</strong>, but this
                      transfer will remove stock from{" "}
                      <strong>
                        {locations.find(
                          (location) => location.id === sourceLocationId,
                        )?.name ?? "the selected source"}
                      </strong>
                      .
                    </p>
                    <p>
                      Please check the source location before creating this
                      transfer.
                    </p>
                  </Banner>
                </div>
              )}
            </div>

            <div className="flex justify-center" aria-hidden="true">
              <span className="flex size-8 items-center justify-center rounded-full border bg-card text-muted-foreground">
                <Icon>
                  <path d="M12 5v14" />
                  <path d="m6 13 6 6 6-6" />
                </Icon>
              </span>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="destination-location"
                className="text-sm font-medium"
              >
                To (destination location)
              </label>

              <select
                id="destination-location"
                value={destinationLocationId}
                onChange={(event) =>
                  setDestinationLocationId(event.target.value)
                }
                required
                disabled={optionsLoading || submitting}
                className={inputClass}
              >
                <option value="">Select destination location</option>

                {locations
                  .filter((location) => location.id !== sourceLocationId)
                  .map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.name}
                      {location.is_default ? " (Default)" : ""}
                    </option>
                  ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="transfer-notes" className="text-sm font-medium">
                Notes{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </label>

              <textarea
                id="transfer-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={3}
                maxLength={1000}
                placeholder="Additional transfer information..."
                className={`${inputClass} resize-none`}
              />
              <p className="text-right text-xs tabular-nums text-muted-foreground">
                {notes.length}/1000
              </p>
            </div>

            {locations.length < 2 && !optionsLoading && (
              <Banner tone="warning">
                <p>
                  At least two active inventory locations are required to
                  create a transfer.
                </p>
              </Banner>
            )}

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
                disabled={
                  submitting ||
                  optionsLoading ||
                  !activeLocationId ||
                  locations.length < 2 ||
                  !sourceLocationId ||
                  !destinationLocationId ||
                  sourceLocationId === destinationLocationId
                }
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