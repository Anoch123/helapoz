"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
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

const INCOMING_TYPES: InventoryMovementType[] = [
  "OPENING",
  "RECEIPT",
  "RETURN_IN",
  "ADJUSTMENT_IN",
  "TRANSFER_IN",
];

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
    : new Intl.DateTimeFormat("en", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function getProductName(row: {
  product: StockBalanceRow["product"];
  variant: StockBalanceRow["variant"];
}) {
  return [
    row.product?.name ?? "Unknown product",
    row.variant?.variant_name && row.variant.variant_name !== "Default"
      ? row.variant.variant_name
      : null,
  ]
    .filter(Boolean)
    .join(" - ");
}

function getUnitLabel(row: { unit: StockBalanceRow["unit"] }) {
  return row.unit?.symbol || row.unit?.code || "";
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

function ErrorMessage({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
    >
      <Icon className="mt-0.5 size-4 shrink-0">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v5M12 16.5v.01" />
      </Icon>
      <p className="min-w-0 flex-1">{message}</p>
    </div>
  );
}

function EmptyState({
  title,
  message,
  tone = "default",
}: {
  title: string;
  message: string;
  tone?: "default" | "warning";
}) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <div
        className={`flex size-12 items-center justify-center rounded-full ${
          tone === "warning"
            ? "bg-amber-500/10 text-amber-600"
            : "bg-muted text-muted-foreground"
        }`}
      >
        <Icon className="size-6">
          {tone === "warning" ? (
            <>
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M3 10h18M8 3v4M16 3v4" />
            </>
          ) : (
            <>
              <path d="M21 8 12 3 3 8l9 5 9-5Z" />
              <path d="M3 8v8l9 5 9-5V8" />
            </>
          )}
        </Icon>
      </div>
      <p className="mt-4 font-medium">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

function SkeletonRows({ columns }: { columns: number }) {
  return (
    <>
      {[0, 1, 2, 3, 4].map((row) => (
        <tr key={row} className="border-t">
          {Array.from({ length: columns }).map((_, cell) => (
            <td key={cell} className="px-4 py-4">
              <div
                className={`h-4 animate-pulse rounded bg-muted ${
                  cell === 0 ? "w-40" : "w-16"
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

const inputClass =
  "w-full rounded-md border bg-background px-3 py-2 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/25 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:cursor-not-allowed disabled:opacity-50";

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
    </div>
  );
}

function SearchInput({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </Icon>
      <input
        id={id}
        type="search"
        maxLength={100}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Product, variant, SKU or barcode"
        className={`${inputClass} pl-9`}
      />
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
        {total === 0 ? (
          "No records"
        ) : (
          <>
            Showing{" "}
            <span className="font-medium tabular-nums text-foreground">
              {(page - 1) * limit + 1}–{Math.min(page * limit, total)}
            </span>{" "}
            of <span className="tabular-nums">{total}</span> · Page {page} of{" "}
            {totalPages}
          </>
        )}
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1 || loading}
          onClick={() => onPageChange(page - 1)}
          className={secondaryButton}
        >
          <Icon>
            <path d="m15 6-6 6 6 6" />
          </Icon>
          Previous
        </button>

        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => onPageChange(page + 1)}
          className={secondaryButton}
        >
          Next
          <Icon>
            <path d="m9 6 6 6-6 6" />
          </Icon>
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Details modal                                                              */
/* -------------------------------------------------------------------------- */

function Modal({
  title,
  subtitle,
  onClose,
  children,
  footer,
}: {
  title: string;
  subtitle?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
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
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border bg-background shadow-xl sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold">{title}</h2>
            {subtitle && <div className="mt-1.5">{subtitle}</div>}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-m-1.5 shrink-0 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Icon>
              <path d="M6 6l12 12M18 6 6 18" />
            </Icon>
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          {children}
        </div>

        {footer && (
          <div className="flex flex-col-reverse gap-2 border-t bg-muted/30 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

function DetailItem({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-medium">{children}</dd>
    </div>
  );
}

function CodeChip({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
      {children}
    </span>
  );
}

function DetailsButton({
  onClick,
  label,
}: {
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium text-emerald-700 hover:bg-emerald-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:text-emerald-400"
    >
      <Icon className="size-4">
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
      </Icon>
      Details
    </button>
  );
}

function BalanceDetailsModal({
  row,
  onClose,
  onViewMovements,
}: {
  row: StockBalanceRow;
  onClose: () => void;
  onViewMovements: () => void;
}) {
  const unit = getUnitLabel(row);
  const onHand = Number(row.quantityOnHand ?? 0);
  const reserved = Number(row.quantityReserved ?? 0);
  const available = Number(row.quantityAvailable ?? 0);

  const reservedPercent =
    onHand > 0 ? Math.min(100, Math.max(0, (reserved / onHand) * 100)) : 0;
  const availablePercent =
    onHand > 0 ? Math.min(100 - reservedPercent, Math.max(0, (available / onHand) * 100)) : 0;

  const health =
    available <= 0
      ? {
          tone: "bg-destructive/10 text-destructive",
          title: "Nothing available",
          text: "There is no stock available to sell or issue at this location.",
        }
      : reserved > 0
        ? {
            tone: "bg-amber-500/10 text-amber-800 dark:text-amber-300",
            title: "Partly reserved",
            text: `${Math.round(reservedPercent)}% of the stock on hand is reserved.`,
          }
        : {
            tone: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
            title: "Fully available",
            text: "All stock on hand is available.",
          };

  return (
    <Modal
      title={getProductName(row)}
      onClose={onClose}
      subtitle={
        <div className="flex flex-wrap items-center gap-1.5">
          <CodeChip>{row.variant?.sku || "No SKU"}</CodeChip>
          {row.variant?.barcode && <CodeChip>{row.variant.barcode}</CodeChip>}
        </div>
      }
      footer={
        <>
          <button type="button" onClick={onClose} className={secondaryButton}>
            Close
          </button>
          <button
            type="button"
            onClick={onViewMovements}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            <Icon>
              <path d="M4 6h16M4 12h10M4 18h6" />
              <path d="m16 16 2 2 4-4" />
            </Icon>
            View movement history
          </button>
        </>
      }
    >
      {/* health */}
      <div className={`rounded-lg px-4 py-3 text-sm ${health.tone}`}>
        <p className="font-semibold">{health.title}</p>
        <p className="mt-0.5">{health.text}</p>
      </div>

      {/* quantities */}
      <div>
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border p-3">
            <p className="text-xs text-muted-foreground">On hand</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {formatQuantity(row.quantityOnHand)}
            </p>
            <p className="text-xs text-muted-foreground">{unit}</p>
          </div>

          <div className="rounded-xl border p-3">
            <p className="text-xs text-muted-foreground">Reserved</p>
            <p
              className={`mt-1 text-xl font-semibold tabular-nums ${
                reserved > 0 ? "text-amber-700 dark:text-amber-400" : ""
              }`}
            >
              {formatQuantity(row.quantityReserved)}
            </p>
            <p className="text-xs text-muted-foreground">{unit}</p>
          </div>

          <div
            className={`rounded-xl border p-3 ${
              available > 0
                ? "border-emerald-500/40 bg-emerald-500/10"
                : "border-destructive/40 bg-destructive/10"
            }`}
          >
            <p className="text-xs text-muted-foreground">Available</p>
            <p
              className={`mt-1 text-xl font-semibold tabular-nums ${
                available > 0
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-destructive"
              }`}
            >
              {formatQuantity(row.quantityAvailable)}
            </p>
            <p className="text-xs text-muted-foreground">{unit}</p>
          </div>
        </div>

        {onHand > 0 && (
          <div className="mt-3">
            <div
              className="flex h-2 overflow-hidden rounded-full bg-muted"
              role="img"
              aria-label={`${Math.round(reservedPercent)}% reserved, ${Math.round(availablePercent)}% available`}
            >
              <div
                className="bg-amber-500"
                style={{ width: `${reservedPercent}%` }}
              />
              <div
                className="bg-emerald-500"
                style={{ width: `${availablePercent}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-amber-500" />
                Reserved
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500" />
                Available
              </span>
            </div>
          </div>
        )}
      </div>

      {/* details */}
      <dl className="grid gap-4 border-t pt-5 sm:grid-cols-2">
        <DetailItem label="Product">
          {row.product?.name ?? "Unknown product"}
        </DetailItem>
        <DetailItem label="Variant">
          {row.variant?.variant_name || "—"}
        </DetailItem>
        <DetailItem label="Location">
          {row.location?.name || "Unknown location"}
        </DetailItem>
        <DetailItem label="Location status">
          {row.location?.status ? (
            <span className="capitalize">
              {row.location.status.toLowerCase()}
            </span>
          ) : (
            "—"
          )}
        </DetailItem>
        <DetailItem label="Unit">
          {row.unit?.symbol || row.unit?.code || "—"}
        </DetailItem>
        <DetailItem label="Last updated">{formatDate(row.updatedAt)}</DetailItem>
      </dl>
    </Modal>
  );
}

function MovementDetailsModal({
  row,
  onClose,
}: {
  row: StockMovementRow;
  onClose: () => void;
}) {
  const unit = getUnitLabel(row);
  const change = Number(row.quantityDelta);
  const incoming = INCOMING_TYPES.includes(row.movementType);

  return (
    <Modal
      title={getProductName(row)}
      onClose={onClose}
      subtitle={
        <div className="flex flex-wrap items-center gap-2">
          <CodeChip>{row.variant?.sku || "No SKU"}</CodeChip>
          <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
              incoming
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : "bg-orange-500/10 text-orange-700 dark:text-orange-400"
            }`}
          >
            <span
              className="size-1.5 rounded-full bg-current"
              aria-hidden="true"
            />
            {MOVEMENT_LABELS[row.movementType] || row.movementType}
          </span>
        </div>
      }
      footer={
        <button type="button" onClick={onClose} className={secondaryButton}>
          Close
        </button>
      }
    >
      {/* change */}
      <div
        className={`rounded-xl p-5 text-center ${
          change > 0
            ? "bg-emerald-500/10"
            : change < 0
              ? "bg-destructive/10"
              : "bg-muted"
        }`}
      >
        <p className="text-xs text-muted-foreground">Quantity change</p>
        <p
          className={`mt-1 text-3xl font-semibold tabular-nums ${
            change > 0
              ? "text-emerald-700 dark:text-emerald-400"
              : change < 0
                ? "text-destructive"
                : ""
          }`}
        >
          {change > 0 ? "+" : ""}
          {formatQuantity(row.quantityDelta)}{" "}
          <span className="text-base font-medium">{unit}</span>
        </p>
      </div>

      {/* before → after */}
      <div className="flex items-center gap-3">
        <div className="flex-1 rounded-xl border p-3 text-center">
          <p className="text-xs text-muted-foreground">Before</p>
          <p className="mt-1 text-xl font-semibold tabular-nums">
            {formatQuantity(row.quantityBefore)}
          </p>
        </div>

        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-full border text-muted-foreground"
        >
          <Icon>
            <path d="M5 12h14" />
            <path d="m13 6 6 6-6 6" />
          </Icon>
        </span>

        <div className="flex-1 rounded-xl border p-3 text-center">
          <p className="text-xs text-muted-foreground">After</p>
          <p className="mt-1 text-xl font-semibold tabular-nums">
            {formatQuantity(row.quantityAfter)}
          </p>
        </div>
      </div>

      {/* details */}
      <dl className="grid gap-4 border-t pt-5 sm:grid-cols-2">
        <DetailItem label="Date">{formatDate(row.createdAt)}</DetailItem>
        <DetailItem label="Location">
          {row.location?.name || "Unknown location"}
        </DetailItem>
        <DetailItem label="Product">
          {row.product?.name ?? "Unknown product"}
        </DetailItem>
        <DetailItem label="Variant">
          {row.variant?.variant_name || "—"}
        </DetailItem>
        <DetailItem label="Unit">
          {row.unit?.symbol || row.unit?.code || "—"}
        </DetailItem>
        <DetailItem label="Reference type">
          {row.referenceType ? (
            <span className="font-mono text-xs">{row.referenceType}</span>
          ) : (
            "—"
          )}
        </DetailItem>
      </dl>

      <div>
        <p className="text-xs text-muted-foreground">Notes</p>
        <p className="mt-1 whitespace-pre-wrap rounded-lg border bg-muted/30 px-3 py-2.5 text-sm">
          {row.notes || "No notes were added to this movement."}
        </p>
      </div>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function InventoryReportsPage() {
  const [activeTab, setActiveTab] = useState<ReportTab>("BALANCES");
  const [selectedBalance, setSelectedBalance] =
    useState<StockBalanceRow | null>(null);
  const [selectedMovement, setSelectedMovement] =
    useState<StockMovementRow | null>(null);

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

  const invalidDateRange = Boolean(
    movementFilters.fromDate &&
      movementFilters.toDate &&
      movementFilters.fromDate > movementFilters.toDate,
  );

  const refreshing = loadingOptions || loadingBalances || loadingMovements;

  const hasMovementFilters = Boolean(
    movementFilters.locationId ||
      movementFilters.movementType ||
      movementFilters.search ||
      movementFilters.fromDate ||
      movementFilters.toDate,
  );

  const hasBalanceFilters = Boolean(
    balanceFilters.locationId || balanceFilters.search,
  );

  const tabs: { id: ReportTab; label: string; count: number }[] = [
    {
      id: "BALANCES",
      label: "Stock balances",
      count: balancePagination.total,
    },
    {
      id: "MOVEMENTS",
      label: "Movement history",
      count: movementPagination.total,
    },
  ];

  function renderBalanceRow(row: StockBalanceRow) {
    const unit = getUnitLabel(row);
    const available = Number(row.quantityAvailable);
    const archived = row.location?.status === "ARCHIVED";

    return (
      <tr key={row.id} className="border-t hover:bg-muted/30">
        <td className="px-4 py-3">
          <div className="font-medium">{getProductName(row)}</div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
              {row.variant?.sku || "No SKU"}
            </span>
            {row.variant?.barcode && (
              <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                {row.variant.barcode}
              </span>
            )}
          </div>
        </td>

        <td className="px-4 py-3">
          <div>{row.location?.name || "Unknown location"}</div>
          {row.location?.status && (
            <span
              className={`mt-1 inline-flex items-center gap-1.5 text-xs ${
                archived
                  ? "text-muted-foreground"
                  : "text-emerald-700 dark:text-emerald-400"
              }`}
            >
              <span
                className="size-1.5 rounded-full bg-current"
                aria-hidden="true"
              />
              <span className="capitalize">
                {row.location.status.toLowerCase()}
              </span>
            </span>
          )}
        </td>

        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
          {formatQuantity(row.quantityOnHand)}{" "}
          <span className="text-muted-foreground">{unit}</span>
        </td>

        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
          <span
            className={
              Number(row.quantityReserved) > 0
                ? "text-amber-700 dark:text-amber-400"
                : ""
            }
          >
            {formatQuantity(row.quantityReserved)}
          </span>{" "}
          <span className="text-muted-foreground">{unit}</span>
        </td>

        <td className="whitespace-nowrap px-4 py-3 text-right">
          <span
            className={`inline-block rounded-md px-2.5 py-1 font-semibold tabular-nums ${
              available > 0
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : "bg-destructive/10 text-destructive"
            }`}
          >
            {formatQuantity(row.quantityAvailable)} {unit}
          </span>
        </td>

        <td className="whitespace-nowrap px-4 py-3 text-sm text-muted-foreground">
          {formatDate(row.updatedAt)}
        </td>

        <td className="whitespace-nowrap px-4 py-3 text-right">
          <DetailsButton
            label={`View details for ${getProductName(row)}`}
            onClick={() => setSelectedBalance(row)}
          />
        </td>
      </tr>
    );
  }

  function renderMovementRow(row: StockMovementRow) {
    const unit = getUnitLabel(row);
    const quantity = Number(row.quantityDelta);
    const incoming = INCOMING_TYPES.includes(row.movementType);

    return (
      <tr key={row.id} className="border-t hover:bg-muted/30">
        <td className="whitespace-nowrap px-4 py-3 text-sm text-muted-foreground">
          {formatDate(row.createdAt)}
        </td>

        <td className="px-4 py-3">
          <div className="font-medium">{getProductName(row)}</div>
          <span className="mt-1 inline-block rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
            {row.variant?.sku || "No SKU"}
          </span>
        </td>

        <td className="px-4 py-3">{row.location?.name || "Unknown location"}</td>

        <td className="px-4 py-3">
          <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${
              incoming
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : "bg-orange-500/10 text-orange-700 dark:text-orange-400"
            }`}
          >
            <span
              className="size-1.5 rounded-full bg-current"
              aria-hidden="true"
            />
            {MOVEMENT_LABELS[row.movementType] || row.movementType}
          </span>
        </td>

        <td className="whitespace-nowrap px-4 py-3 text-right">
          <span
            className={`inline-block rounded-md px-2.5 py-1 font-semibold tabular-nums ${
              quantity > 0
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : quantity < 0
                  ? "bg-destructive/10 text-destructive"
                  : "bg-muted text-muted-foreground"
            }`}
          >
            {quantity > 0 ? "+" : ""}
            {formatQuantity(row.quantityDelta)} {unit}
          </span>
        </td>

        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
          <span className="text-muted-foreground">
            {formatQuantity(row.quantityBefore)}
          </span>
          <Icon className="mx-1.5 inline size-3.5 text-muted-foreground">
            <path d="M5 12h14" />
            <path d="m13 6 6 6-6 6" />
          </Icon>
          <span className="font-medium">
            {formatQuantity(row.quantityAfter)}
          </span>
        </td>

        <td className="max-w-56 px-4 py-3 text-sm">
          <div className="truncate">{row.notes || "—"}</div>
          {row.referenceType && (
            <div className="mt-0.5 font-mono text-xs text-muted-foreground">
              {row.referenceType}
            </div>
          )}
        </td>

        <td className="whitespace-nowrap px-4 py-3 text-right">
          <DetailsButton
            label={`View details for ${getProductName(row)}`}
            onClick={() => setSelectedMovement(row)}
          />
        </td>
      </tr>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-8">
      {/* HEADER */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Inventory reports
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
            View current stock balances and the full history of inventory
            movements.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshAll()}
          disabled={refreshing}
          className={secondaryButton}
        >
          <Icon className={`size-4 ${refreshing ? "animate-spin" : ""}`}>
            <path d="M20 12a8 8 0 1 1-2.3-5.7" />
            <path d="M20 4v5h-5" />
          </Icon>
          Refresh reports
        </button>
      </header>

      {/* TABS */}
      <div
        role="tablist"
        aria-label="Report type"
        className="flex gap-1 border-b"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-600 ${
              activeTab === tab.id
                ? "border-emerald-600 text-emerald-700 dark:text-emerald-400"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
            <span
              className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                activeTab === tab.id
                  ? "bg-emerald-500/10"
                  : "bg-muted"
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {optionsError && <ErrorMessage message={optionsError} />}

      {/* BALANCES */}
      {activeTab === "BALANCES" && (
        <section className="space-y-4">
          <div className="grid grid-cols-1 gap-4 rounded-xl border bg-card p-4 md:grid-cols-2">
            <Field label="Inventory location" htmlFor="balance-location">
              <select
                id="balance-location"
                value={balanceFilters.locationId}
                onChange={(event) =>
                  updateBalanceFilters({
                    locationId: event.target.value,
                  })
                }
                disabled={loadingOptions}
                className={inputClass}
              >
                <option value="">All locations</option>
                {options.locations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name}
                    {location.status === "ARCHIVED" ? " (Archived)" : ""}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Search product" htmlFor="balance-search">
              <SearchInput
                id="balance-search"
                value={balanceFilters.search}
                onChange={(search) => updateBalanceFilters({ search })}
              />
            </Field>
          </div>

          {balanceError && <ErrorMessage message={balanceError} />}

          <div className="overflow-hidden rounded-xl border bg-card">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-sm">
                <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Product</th>
                    <th className="px-4 py-3 font-medium">Location</th>
                    <th className="px-4 py-3 text-right font-medium">
                      On hand
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      Reserved
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      Available
                    </th>
                    <th className="px-4 py-3 font-medium">Last updated</th>
                    <th className="px-4 py-3 text-right font-medium">
                      <span className="sr-only">Details</span>
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {loadingBalances ? (
                    <SkeletonRows columns={7} />
                  ) : balances.length === 0 ? (
                    <tr>
                      <td colSpan={7}>
                        <EmptyState
                          title={
                            hasBalanceFilters
                              ? "No balances match your filters"
                              : "No stock balances yet"
                          }
                          message={
                            hasBalanceFilters
                              ? "Try a different location or search term."
                              : "Balances appear here once you record opening stock or receive products."
                          }
                        />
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
              onPageChange={(page) => updateBalanceFilters({ page })}
            />
          </div>
        </section>
      )}

      {/* MOVEMENTS */}
      {activeTab === "MOVEMENTS" && (
        <section className="space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Inventory location" htmlFor="movement-location">
                <select
                  id="movement-location"
                  value={movementFilters.locationId}
                  onChange={(event) =>
                    updateMovementFilters({
                      locationId: event.target.value,
                    })
                  }
                  disabled={loadingOptions}
                  className={inputClass}
                >
                  <option value="">All locations</option>
                  {options.locations.map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.name}
                      {location.status === "ARCHIVED" ? " (Archived)" : ""}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Movement type" htmlFor="movement-type">
                <select
                  id="movement-type"
                  value={movementFilters.movementType}
                  onChange={(event) =>
                    updateMovementFilters({
                      movementType: event.target.value,
                    })
                  }
                  className={inputClass}
                >
                  <option value="">All movement types</option>
                  {options.movementTypes.map((type) => (
                    <option key={type} value={type}>
                      {MOVEMENT_LABELS[type] || type}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Search product" htmlFor="movement-search">
                <SearchInput
                  id="movement-search"
                  value={movementFilters.search}
                  onChange={(search) => updateMovementFilters({ search })}
                />
              </Field>

              <Field label="From date" htmlFor="movement-from">
                <input
                  id="movement-from"
                  type="date"
                  max={movementFilters.toDate || undefined}
                  value={movementFilters.fromDate}
                  onChange={(event) =>
                    updateMovementFilters({
                      fromDate: event.target.value,
                    })
                  }
                  aria-invalid={invalidDateRange}
                  className={`${inputClass} aria-[invalid=true]:border-destructive`}
                />
              </Field>

              <Field label="To date" htmlFor="movement-to">
                <input
                  id="movement-to"
                  type="date"
                  min={movementFilters.fromDate || undefined}
                  value={movementFilters.toDate}
                  onChange={(event) =>
                    updateMovementFilters({
                      toDate: event.target.value,
                    })
                  }
                  aria-invalid={invalidDateRange}
                  className={`${inputClass} aria-[invalid=true]:border-destructive`}
                />
              </Field>

              {hasMovementFilters && (
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() =>
                      updateMovementFilters({
                        locationId: "",
                        movementType: "",
                        search: "",
                        fromDate: "",
                        toDate: "",
                      })
                    }
                    className={`${secondaryButton} w-full sm:w-auto`}
                  >
                    <Icon>
                      <path d="M6 6l12 12M18 6 6 18" />
                    </Icon>
                    Clear filters
                  </button>
                </div>
              )}
            </div>
          </div>

          {invalidDateRange && (
            <ErrorMessage message="From Date cannot be later than To Date. Please correct the date range." />
          )}

          {movementError && <ErrorMessage message={movementError} />}

          <div className="overflow-hidden rounded-xl border bg-card">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1250px] text-sm">
                <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Product</th>
                    <th className="px-4 py-3 font-medium">Location</th>
                    <th className="px-4 py-3 font-medium">Movement</th>
                    <th className="px-4 py-3 text-right font-medium">Change</th>
                    <th className="px-4 py-3 text-right font-medium">
                      Before → After
                    </th>
                    <th className="px-4 py-3 font-medium">
                      Reference / Notes
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      <span className="sr-only">Details</span>
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {invalidDateRange ? (
                    <tr>
                      <td colSpan={8}>
                        <EmptyState
                          tone="warning"
                          title="Check your date range"
                          message="Correct the date range to view movements."
                        />
                      </td>
                    </tr>
                  ) : loadingMovements ? (
                    <SkeletonRows columns={8} />
                  ) : movements.length === 0 ? (
                    <tr>
                      <td colSpan={8}>
                        <EmptyState
                          title={
                            hasMovementFilters
                              ? "No movements match your filters"
                              : "No inventory movements yet"
                          }
                          message={
                            hasMovementFilters
                              ? "Try widening the date range or clearing a filter."
                              : "Every receipt, issue, sale, adjustment and transfer will be listed here."
                          }
                        />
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
              onPageChange={(page) => updateMovementFilters({ page })}
            />
          </div>
        </section>
      )}

      {/* DETAILS MODALS */}
      {selectedBalance && (
        <BalanceDetailsModal
          row={selectedBalance}
          onClose={() => setSelectedBalance(null)}
          onViewMovements={() => {
            updateMovementFilters({
              search:
                selectedBalance.variant?.sku ||
                selectedBalance.product?.name ||
                "",
            });
            setSelectedBalance(null);
            setActiveTab("MOVEMENTS");
          }}
        />
      )}

      {selectedMovement && (
        <MovementDetailsModal
          row={selectedMovement}
          onClose={() => setSelectedMovement(null)}
        />
      )}
    </div>
  );
}