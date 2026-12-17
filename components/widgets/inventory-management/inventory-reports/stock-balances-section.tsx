
"use client";

import {
  formatDate,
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
  secondaryButton,
} from "@/lib/constants/helper-constants";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useInventoryReports } from "@/hooks/use-inventory-reports";
import { StockBalanceRow } from "@/lib/types/helper.type";

type ReportsState = ReturnType<typeof useInventoryReports>;

type Props = {
  options: ReportsState["options"];
  filters: ReportsState["balanceFilters"];
  pagination: ReportsState["balancePagination"];
  rows: StockBalanceRow[];
  loading: boolean;
  loadingOptions: boolean;
  onUpdateFilters: ReportsState["updateBalanceFilters"];
  onSelectRow: (row: StockBalanceRow) => void;
};

export function StockBalancesSection({
  options,
  filters,
  pagination,
  rows,
  loading,
  loadingOptions,
  onUpdateFilters,
  onSelectRow,
}: Props) {
  const hasFilters = Boolean(filters.locationId || filters.search);

  function renderRow(row: StockBalanceRow) {
    const unit = getUnitLabel(row);
    const reserved = Number(row.quantityReserved ?? 0);
    const available = Number(row.quantityAvailable ?? 0);

    return (
      <tr key={row.id} className="border-t hover:bg-muted/30">
        <td className="px-4 py-3">
          <div className="font-medium">{getProductName(row)}</div>

          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="inline-block rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
              {row.variant?.sku || "No SKU"}
            </span>

            {row.variant?.variant_name && (
              <span className="text-xs text-muted-foreground">
                {row.variant.variant_name}
              </span>
            )}
          </div>
        </td>

        <td className="px-4 py-3">
          <div className="font-medium">
            {row.location?.name || "Unknown location"}
          </div>

          {row.location?.status && (
            <span className="mt-1 inline-block text-xs capitalize text-muted-foreground">
              {row.location.status.toLowerCase()}
            </span>
          )}
        </td>

        <td className="whitespace-nowrap px-4 py-3 text-right">
          <span className="font-semibold tabular-nums">
            {formatQuantity(row.quantityOnHand)}
          </span>
          <span className="ml-1 text-xs text-muted-foreground">{unit}</span>
        </td>

        <td className="whitespace-nowrap px-4 py-3 text-right">
          <span
            className={`font-medium tabular-nums ${
              reserved > 0
                ? "text-amber-700 dark:text-amber-400"
                : "text-muted-foreground"
            }`}
          >
            {formatQuantity(row.quantityReserved)}
          </span>
          <span className="ml-1 text-xs text-muted-foreground">{unit}</span>
        </td>

        <td className="whitespace-nowrap px-4 py-3 text-right">
          <span
            className={`inline-block rounded-md px-2.5 py-1 font-semibold tabular-nums ${
              available > 0
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : available < 0
                  ? "bg-destructive/10 text-destructive"
                  : "bg-muted text-muted-foreground"
            }`}
          >
            {formatQuantity(row.quantityAvailable)}
          </span>
          <span className="ml-1 text-xs text-muted-foreground">{unit}</span>
        </td>

        <td className="whitespace-nowrap px-4 py-3 text-sm text-muted-foreground">
          {formatDate(row.updatedAt)}
        </td>

        <td className="whitespace-nowrap px-4 py-3 text-right">
          <DetailsButton
            label={`View stock details for ${getProductName(row)}`}
            onClick={() => onSelectRow(row)}
          />
        </td>
      </tr>
    );
  }

  return (
    <section className="space-y-4">
      <div className="rounded-xl border bg-card p-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Inventory location" htmlFor="balance-location">
            <Select
              value={filters.locationId || "all"}
              onValueChange={(value) =>
                onUpdateFilters({
                  locationId: value === "all" ? "" : value ?? "",
                })
              }
              disabled={loadingOptions}
            >
              <SelectTrigger
                id="balance-location"
                className="w-full"
              >
                <SelectValue placeholder="All locations" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="all">
                  All locations
                </SelectItem>

                {options.locations.map((location) => (
                  <SelectItem
                    key={location.id}
                    value={location.id}
                  >
                    {location.name}
                    {location.status === "ARCHIVED"
                      ? " (Archived)"
                      : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Search product" htmlFor="balance-search">
            <SearchInput
              id="balance-search"
              value={filters.search}
              onChange={(search) => onUpdateFilters({ search })}
            />
          </Field>

          {hasFilters && (
            <div className="flex items-end">
              <button
                type="button"
                onClick={() =>
                  onUpdateFilters({
                    locationId: "",
                    search: "",
                  })
                }
                className={`${secondaryButton} w-full sm:w-auto`}
              >
                <IconSVG>
                  <path d="M6 6l12 12M18 6 6 18" />
                </IconSVG>
                Clear filters
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Location</th>
                <th className="px-4 py-3 text-right font-medium">On hand</th>
                <th className="px-4 py-3 text-right font-medium">Reserved</th>
                <th className="px-4 py-3 text-right font-medium">Available</th>
                <th className="px-4 py-3 font-medium">Last updated</th>
                <th className="px-4 py-3 text-right font-medium">
                  <span className="sr-only">Details</span>
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <SkeletonRows columns={7} />
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      title={
                        hasFilters
                          ? "No stock balances match your filters"
                          : "No stock balances yet"
                      }
                      description={
                        hasFilters
                          ? "Try another search term or clear your filters."
                          : "Stock balances will appear here when inventory is added to your locations."
                      }
                    />
                  </td>
                </tr>
              ) : (
                rows.map(renderRow)
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={filters.page}
          total={pagination.total}
          limit={pagination.limit}
          loading={loading}
          onPageChange={(page) => onUpdateFilters({ page })}
        />
      </div>
    </section>
  );
}
