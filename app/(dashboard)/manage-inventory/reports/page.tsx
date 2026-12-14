
"use client";

import { useState } from "react";
import {
  InventoryMovementType,
  StockBalanceRow,
  StockMovementRow,
  useInventoryReports,
} from "@/hooks/use-inventory-reports";

type ReportTab = "BALANCES" | "MOVEMENTS";

const MOVEMENT_LABELS: Record<InventoryMovementType, string> = {
  OPENING: "Opening Stock",
  RECEIPT: "Stock Receipt",
  ISSUE: "Stock Issue",
  SALE: "Sale",
  RETURN_IN: "Return In",
  RETURN_OUT: "Return Out",
  ADJUSTMENT_IN: "Adjustment In",
  ADJUSTMENT_OUT: "Adjustment Out",
  TRANSFER_IN: "Transfer In",
  TRANSFER_OUT: "Transfer Out",
};

function formatQuantity(value: number | string | null | undefined) {
  const quantity = Number(value ?? 0);

  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 4,
  }).format(quantity);
}

function formatDate(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString();
}

function getProductName(row: {
  product: StockBalanceRow["product"];
  variant: StockBalanceRow["variant"];
}) {
  return [
    row.product?.name ?? "Unknown product",
    row.variant?.variant_name &&
    row.variant.variant_name !== "Default"
      ? row.variant.variant_name
      : null,
  ]
    .filter(Boolean)
    .join(" - ");
}

function getUnitLabel(row: {
  unit: StockBalanceRow["unit"];
}) {
  return row.unit?.symbol || row.unit?.code || "";
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
      {message}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="py-12 text-center text-sm text-muted-foreground">
      {message}
    </div>
  );
}

function Pagination({
  page,
  total,
  limit,
  loading,
  onPageChange,
}: {
  page: number;
  total: number;
  limit: number;
  loading: boolean;
  onPageChange: (page: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="flex flex-col gap-3 border-t px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">
        {total === 0
          ? "No records"
          : `Showing ${(page - 1) * limit + 1}–${Math.min(
              page * limit,
              total,
            )} of ${total}`}
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1 || loading}
          onClick={() => onPageChange(page - 1)}
          className="rounded-md border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
        >
          Previous
        </button>

        <span className="text-sm">
          Page {page} of {totalPages}
        </span>

        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => onPageChange(page + 1)}
          className="rounded-md border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export default function InventoryReportsPage() {
  const [activeTab, setActiveTab] =
    useState<ReportTab>("BALANCES");

  const {
    options,
    balances,
    balancePagination,
    balanceFilters,
    updateBalanceFilters,
    loadingBalances,
    balanceError,
    movements,
    movementPagination,
    movementFilters,
    updateMovementFilters,
    loadingMovements,
    movementError,
    loadingOptions,
    optionsError,
    refreshAll,
  } = useInventoryReports();

  const invalidDateRange =
    Boolean(
      movementFilters.fromDate &&
      movementFilters.toDate &&
      movementFilters.fromDate > movementFilters.toDate,
    );

  function renderBalanceRow(row: StockBalanceRow) {
    const unit = getUnitLabel(row);

    return (
      <tr key={row.id} className="border-t">
        <td className="px-4 py-3">
          <div className="font-medium">{getProductName(row)}</div>
          <div className="text-xs text-muted-foreground">
            SKU: {row.variant?.sku || "—"}
            {row.variant?.barcode
              ? ` | Barcode: ${row.variant.barcode}`
              : ""}
          </div>
        </td>

        <td className="px-4 py-3">
          <div>{row.location?.name || "Unknown location"}</div>
          <div className="text-xs text-muted-foreground">
            {row.location?.status || ""}
          </div>
        </td>

        <td className="px-4 py-3 text-right tabular-nums">
          {formatQuantity(row.quantityOnHand)} {unit}
        </td>

        <td className="px-4 py-3 text-right tabular-nums">
          {formatQuantity(row.quantityReserved)} {unit}
        </td>

        <td className="px-4 py-3 text-right font-semibold tabular-nums">
          {formatQuantity(row.quantityAvailable)} {unit}
        </td>

        <td className="px-4 py-3 text-sm text-muted-foreground">
          {formatDate(row.updatedAt)}
        </td>
      </tr>
    );
  }

  function renderMovementRow(row: StockMovementRow) {
    const unit = getUnitLabel(row);
    const quantity = Number(row.quantityDelta);

    return (
      <tr key={row.id} className="border-t">
        <td className="whitespace-nowrap px-4 py-3 text-sm">
          {formatDate(row.createdAt)}
        </td>

        <td className="px-4 py-3">
          <div className="font-medium">{getProductName(row)}</div>
          <div className="text-xs text-muted-foreground">
            SKU: {row.variant?.sku || "—"}
          </div>
        </td>

        <td className="px-4 py-3">
          {row.location?.name || "Unknown location"}
        </td>

        <td className="px-4 py-3 text-sm">
          {MOVEMENT_LABELS[row.movementType] || row.movementType}
        </td>

        <td
          className={`px-4 py-3 text-right font-medium tabular-nums ${
            quantity > 0
              ? "text-green-700"
              : quantity < 0
                ? "text-red-700"
                : ""
          }`}
        >
          {quantity > 0 ? "+" : ""}
          {formatQuantity(row.quantityDelta)} {unit}
        </td>

        <td className="px-4 py-3 text-right tabular-nums">
          {formatQuantity(row.quantityBefore)}
        </td>

        <td className="px-4 py-3 text-right tabular-nums">
          {formatQuantity(row.quantityAfter)}
        </td>

        <td className="max-w-56 px-4 py-3 text-sm">
          <div className="truncate">{row.notes || "—"}</div>
          {row.referenceType && (
            <div className="text-xs text-muted-foreground">
              {row.referenceType}
            </div>
          )}
        </td>
      </tr>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">
            Inventory Reports
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            View stock balances and inventory movement history.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshAll()}
          disabled={
            loadingOptions ||
            loadingBalances ||
            loadingMovements
          }
          className="rounded-md border px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          Refresh Reports
        </button>
      </div>

      <div className="flex gap-2 border-b">
        <button
          type="button"
          onClick={() => setActiveTab("BALANCES")}
          className={`border-b-2 px-4 py-3 text-sm font-medium ${
            activeTab === "BALANCES"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground"
          }`}
        >
          Stock Balances
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("MOVEMENTS")}
          className={`border-b-2 px-4 py-3 text-sm font-medium ${
            activeTab === "MOVEMENTS"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground"
          }`}
        >
          Movement History
        </button>
      </div>

      {optionsError && <ErrorMessage message={optionsError} />}

      {activeTab === "BALANCES" && (
        <section className="space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Inventory Location
              </label>

              <select
                value={balanceFilters.locationId}
                onChange={(event) =>
                  updateBalanceFilters({
                    locationId: event.target.value,
                  })
                }
                disabled={loadingOptions}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              >
                <option value="">All locations</option>
                {options.locations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name}
                    {location.status === "ARCHIVED"
                      ? " (Archived)"
                      : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Search Product
              </label>

              <input
                type="search"
                maxLength={100}
                value={balanceFilters.search}
                onChange={(event) =>
                  updateBalanceFilters({
                    search: event.target.value,
                  })
                }
                placeholder="Product, variant, SKU or barcode"
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          {balanceError && <ErrorMessage message={balanceError} />}

          <div className="overflow-hidden rounded-lg border">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-sm">
                <thead className="bg-muted/50 text-left">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3 text-right">On Hand</th>
                    <th className="px-4 py-3 text-right">Reserved</th>
                    <th className="px-4 py-3 text-right">Available</th>
                    <th className="px-4 py-3">Last Updated</th>
                  </tr>
                </thead>

                <tbody>
                  {loadingBalances ? (
                    <tr>
                      <td colSpan={6}>
                        <EmptyState message="Loading stock balances..." />
                      </td>
                    </tr>
                  ) : balances.length === 0 ? (
                    <tr>
                      <td colSpan={6}>
                        <EmptyState message="No stock balance records found." />
                      </td>
                    </tr>
                  ) : (
                    balances.map(renderBalanceRow)
                  )}
                </tbody>
              </table>
            </div>

            <Pagination
              page={balanceFilters.page}
              total={balancePagination.total}
              limit={balancePagination.limit}
              loading={loadingBalances}
              onPageChange={(page) =>
                updateBalanceFilters({ page })
              }
            />
          </div>
        </section>
      )}

      {activeTab === "MOVEMENTS" && (
        <section className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Inventory Location
              </label>

              <select
                value={movementFilters.locationId}
                onChange={(event) =>
                  updateMovementFilters({
                    locationId: event.target.value,
                  })
                }
                disabled={loadingOptions}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              >
                <option value="">All locations</option>
                {options.locations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name}
                    {location.status === "ARCHIVED"
                      ? " (Archived)"
                      : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Movement Type
              </label>

              <select
                value={movementFilters.movementType}
                onChange={(event) =>
                  updateMovementFilters({
                    movementType: event.target.value,
                  })
                }
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              >
                <option value="">All movement types</option>
                {options.movementTypes.map((type) => (
                  <option key={type} value={type}>
                    {MOVEMENT_LABELS[type] || type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Search Product
              </label>

              <input
                type="search"
                maxLength={100}
                value={movementFilters.search}
                onChange={(event) =>
                  updateMovementFilters({
                    search: event.target.value,
                  })
                }
                placeholder="Product, variant, SKU or barcode"
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                From Date
              </label>

              <input
                type="date"
                max={movementFilters.toDate || undefined}
                value={movementFilters.fromDate}
                onChange={(event) =>
                  updateMovementFilters({
                    fromDate: event.target.value,
                  })
                }
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                To Date
              </label>

              <input
                type="date"
                min={movementFilters.fromDate || undefined}
                value={movementFilters.toDate}
                onChange={(event) =>
                  updateMovementFilters({
                    toDate: event.target.value,
                  })
                }
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          {invalidDateRange && (
            <ErrorMessage message="From Date cannot be later than To Date. Please correct the date range." />
          )}

          {movementError && <ErrorMessage message={movementError} />}

          <div className="overflow-hidden rounded-lg border">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1250px] text-sm">
                <thead className="bg-muted/50 text-left">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Movement</th>
                    <th className="px-4 py-3 text-right">Change</th>
                    <th className="px-4 py-3 text-right">Before</th>
                    <th className="px-4 py-3 text-right">After</th>
                    <th className="px-4 py-3">Reference / Notes</th>
                  </tr>
                </thead>

                <tbody>
                  {invalidDateRange ? (
                    <tr>
                      <td colSpan={8}>
                        <EmptyState message="Correct the date range to view movements." />
                      </td>
                    </tr>
                  ) : loadingMovements ? (
                    <tr>
                      <td colSpan={8}>
                        <EmptyState message="Loading movement history..." />
                      </td>
                    </tr>
                  ) : movements.length === 0 ? (
                    <tr>
                      <td colSpan={8}>
                        <EmptyState message="No inventory movements found." />
                      </td>
                    </tr>
                  ) : (
                    movements.map(renderMovementRow)
                  )}
                </tbody>
              </table>
            </div>

            <Pagination
              page={movementFilters.page}
              total={movementPagination.total}
              limit={movementPagination.limit}
              loading={loadingMovements || invalidDateRange}
              onPageChange={(page) =>
                updateMovementFilters({ page })
              }
            />
          </div>
        </section>
      )}
    </div>
  );
}
