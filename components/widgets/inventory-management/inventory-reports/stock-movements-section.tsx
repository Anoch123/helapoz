"use client";

import type {
  StockMovementRow,
  useInventoryReports,
} from "@/hooks/use-inventory-reports";

import { INCOMING_TYPES, MOVEMENT_LABELS } from "@/lib/types/helper.type";

import {
  formatQuantity,
  getProductName,
  getUnitLabel,
} from "@/lib/utils/helper-functions";

import { IconSVG } from "../../layouts/page-kit";

import {
  DetailsButton,
  EmptyState,
  Field,
  Pagination,
  SearchInput,
  SkeletonRows,
} from "./report-shared";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DateRangePicker, getRangeLabel } from "@/components/ui/date-range-picker";

type ReportsState = ReturnType<typeof useInventoryReports>;

function dayLabel(value: StockMovementRow["createdAt"]) {
  return new Date(value).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function timeLabel(value: StockMovementRow["createdAt"]) {
  return new Date(value).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

type Props = {
  options: ReportsState["options"];
  filters: ReportsState["movementFilters"];
  pagination: ReportsState["movementPagination"];
  rows: StockMovementRow[];
  loading: boolean;
  loadingOptions: boolean;
  onUpdateFilters: ReportsState["updateMovementFilters"];
  onSelectRow: (row: StockMovementRow) => void;
};

export function StockMovementsSection({
  options,
  filters,
  pagination,
  rows,
  loading,
  loadingOptions,
  onUpdateFilters,
  onSelectRow,
}: Props) {
  const invalidDateRange = Boolean(
    filters.fromDate && filters.toDate && filters.fromDate > filters.toDate,
  );

  const hasFilters = Boolean(
    filters.locationId ||
    filters.movementType ||
    filters.search ||
    filters.fromDate ||
    filters.toDate,
  );

  const locationName = options.locations.find(
    (location) => location.id === filters.locationId,
  )?.name;

  const chips = [
    filters.locationId && {
      label: locationName || "Selected location",
      clear: { locationId: "" },
    },
    filters.movementType && {
      label:
        MOVEMENT_LABELS[
          filters.movementType as StockMovementRow["movementType"]
        ] || filters.movementType,
      clear: { movementType: "" },
    },
    filters.search && {
      label: `“${filters.search}”`,
      clear: { search: "" },
    },
    (filters.fromDate || filters.toDate) && {
      label: getRangeLabel(filters),
      clear: { fromDate: "", toDate: "" },
    },
  ].filter((chip) => !!chip);

  // Keeps the server's row order; a new group starts when the day changes.
  const days: { label: string; rows: StockMovementRow[] }[] = [];

  for (const row of rows) {
    const label = dayLabel(row.createdAt);
    const last = days[days.length - 1];

    if (last?.label === label) last.rows.push(row);
    else days.push({ label, rows: [row] });
  }

  function renderRow(row: StockMovementRow) {
    const unit = getUnitLabel(row);
    const quantity = Number(row.quantityDelta);

    const incoming = (INCOMING_TYPES as readonly string[]).includes(
      row.movementType,
    );

    return (
      <li
        key={row.id}
        className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3 transition-colors hover:bg-muted/30 lg:grid-cols-[auto_minmax(0,1.4fr)_minmax(0,1fr)_auto_auto]"
      >
        <div
          className={`grid size-10 place-items-center rounded-full ${
            incoming
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              : "bg-orange-500/10 text-orange-700 dark:text-orange-400"
          }`}
        >
          <IconSVG className="size-4">
            {incoming ? (
              <path d="M12 5v14m-6-6 6 6 6-6" />
            ) : (
              <path d="M12 19V5m-6 6 6-6 6 6" />
            )}
          </IconSVG>
        </div>

        <div className="min-w-0">
          <div className="truncate font-medium">{getProductName(row)}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            <span className="font-mono">{row.variant?.sku || "No SKU"}</span>
            <span>·</span>
            <span>{row.location?.name || "Unknown location"}</span>
          </div>
        </div>

        <div className="col-start-2 row-start-2 min-w-0 text-xs text-muted-foreground lg:col-start-3 lg:row-start-1">
          <div className="font-medium text-foreground">
            {MOVEMENT_LABELS[row.movementType] || row.movementType}
            <span className="ml-2 font-normal tabular-nums text-muted-foreground">
              {timeLabel(row.createdAt)}
            </span>
          </div>
          {(row.notes || row.referenceType) && (
            <div className="mt-0.5 truncate" title={row.notes || undefined}>
              {row.referenceType && (
                <span className="mr-2 font-mono">{row.referenceType}</span>
              )}
              {row.notes}
            </div>
          )}
        </div>

        <div className="col-start-3 row-start-1 text-right tabular-nums lg:col-start-4 lg:min-w-40">
          <div
            className={`whitespace-nowrap text-base font-semibold ${
              quantity > 0
                ? "text-emerald-700 dark:text-emerald-400"
                : quantity < 0
                  ? "text-destructive"
                  : "text-muted-foreground"
            }`}
          >
            {quantity > 0 ? "+" : ""}
            {formatQuantity(row.quantityDelta)} {unit}
          </div>
          <div className="whitespace-nowrap text-xs text-muted-foreground">
            {formatQuantity(row.quantityBefore)} →{" "}
            <span className="font-medium text-foreground">
              {formatQuantity(row.quantityAfter)}
            </span>
          </div>
        </div>

        <div className="col-start-3 row-start-2 text-right lg:col-start-5 lg:row-start-1">
          <DetailsButton
            label={`View details for ${getProductName(row)}`}
            onClick={() => onSelectRow(row)}
          />
        </div>
      </li>
    );
  }

  return (
    <section className="overflow-clip rounded-xl border bg-card">
      <div className="space-y-3 border-b p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
          <Field label="Search product" htmlFor="movement-search">
            <SearchInput
              id="movement-search"
              value={filters.search}
              onChange={(search) => onUpdateFilters({ search })}
            />
          </Field>

          <Field label="Inventory location" htmlFor="movement-location">
            <Select
              value={filters.locationId || "all"}
              onValueChange={(value) =>
                onUpdateFilters({
                  locationId: value == null || value === "all" ? "" : value,
                })
              }
              disabled={loadingOptions}
            >
              <SelectTrigger id="movement-location" className="w-full">
                <SelectValue placeholder="All locations" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="all">All locations</SelectItem>

                {options.locations.map((location) => (
                  <SelectItem key={location.id} value={location.id}>
                    {location.name}
                    {location.status === "ARCHIVED" ? " (Archived)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Movement type" htmlFor="movement-type">
            <Select
              value={filters.movementType || "all"}
              onValueChange={(value) =>
                onUpdateFilters({
                  movementType: value == null || value === "all" ? "" : value,
                })
              }
            >
              <SelectTrigger id="movement-type" className="w-full">
                <SelectValue placeholder="All movement types" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="all">All movement types</SelectItem>

                {options.movementTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {MOVEMENT_LABELS[type] || type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium">Date range</span>
            <DateRangePicker
              fromDate={filters.fromDate}
              toDate={filters.toDate}
              invalid={invalidDateRange}
              onChange={(range) => onUpdateFilters(range)}
            />
          </div>
        </div>

        {chips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {chips.map((chip) => (
              <button
                key={Object.keys(chip.clear)[0]}
                type="button"
                onClick={() => onUpdateFilters(chip.clear)}
                aria-label={`Remove filter ${chip.label}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium hover:bg-muted/70"
              >
                {chip.label}
                <IconSVG className="size-3">
                  <path d="M6 6l12 12M18 6 6 18" />
                </IconSVG>
              </button>
            ))}
            <button
              type="button"
              onClick={() =>
                onUpdateFilters({
                  locationId: "",
                  movementType: "",
                  search: "",
                  fromDate: "",
                  toDate: "",
                })
              }
              className="text-xs font-medium text-muted-foreground hover:text-foreground hover:underline"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {invalidDateRange ? (
        <EmptyState
          title="No movements to display"
          description="Correct the date range to view inventory movements."
        />
      ) : loading ? (
        <table className="w-full text-sm">
          <tbody>
            <SkeletonRows columns={4} />
          </tbody>
        </table>
      ) : rows.length === 0 ? (
        <EmptyState
          title={
            hasFilters
              ? "No movements match your filters"
              : "No inventory movements yet"
          }
          description={
            hasFilters
              ? "Try widening the date range or clearing a filter."
              : "Every receipt, issue, sale, adjustment and transfer will be listed here."
          }
        />
      ) : (
        days.map((day) => (
          <div key={day.label}>
            <h3 className="border-b bg-muted/50 px-4 py-2 text-xs font-semibold text-muted-foreground">
              {day.label}
            </h3>
            <ul className="divide-y border-b last:border-b-0">
              {day.rows.map(renderRow)}
            </ul>
          </div>
        ))
      )}

      <Pagination
        page={filters.page}
        total={pagination.total}
        limit={pagination.limit}
        loading={loading || invalidDateRange}
        onPageChange={(page) => onUpdateFilters({ page })}
      />
    </section>
  );
}