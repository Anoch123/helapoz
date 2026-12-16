
"use client";

import type { StockBalanceRow } from "@/hooks/use-inventory-reports";

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  formatDate,
  formatQuantity,
  getProductName,
  getUnitLabel,
} from "@/lib/utils/helper-functions";

import { CodeChip } from "../widgets/inventory-management/inventory-reports/report-shared";
import { DetailItem, IconSVG } from "../widgets/layouts/page-kit";

import {
  Calendar,
  CircleDot,
  Layers,
  MapPin,
  Package,
  Ruler,
} from "lucide-react";

import { secondaryButton } from "@/lib/constants/helper-constants";

interface BalanceDetailsModalProps {
  row: StockBalanceRow;
  onClose: () => void;
  onViewMovements: () => void;
}

export function BalanceDetailsModal({
  row,
  onClose,
  onViewMovements,
}: BalanceDetailsModalProps) {
  const unit = getUnitLabel(row);
  const onHand = Number(row.quantityOnHand ?? 0);
  const reserved = Number(row.quantityReserved ?? 0);
  const available = Number(row.quantityAvailable ?? 0);

  const reservedPercent =
    onHand > 0
      ? Math.min(100, Math.max(0, (reserved / onHand) * 100))
      : 0;

  const availablePercent =
    onHand > 0
      ? Math.min(
          100 - reservedPercent,
          Math.max(0, (available / onHand) * 100),
        )
      : 0;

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
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="flex max-h-[92vh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
        {/* Header */}
        <DialogHeader className="shrink-0 border-b px-5 py-4 text-left sm:px-6">
          <DialogTitle className="truncate text-lg font-semibold">
            {getProductName(row)}
          </DialogTitle>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <CodeChip>{row.variant?.sku || "No SKU"}</CodeChip>

            {row.variant?.barcode && (
              <CodeChip>{row.variant.barcode}</CodeChip>
            )}
          </div>
        </DialogHeader>

        {/* Content */}
        <div className="space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Stock health */}
          <div className={`rounded-lg px-4 py-3 text-sm ${health.tone}`}>
            <p className="font-semibold">{health.title}</p>
            <p className="mt-0.5">{health.text}</p>
          </div>

          {/* Quantity summary */}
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

            {/* Stock distribution */}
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

          {/* Details */}
          <dl className="grid gap-4 border-t pt-5 sm:grid-cols-2">
            <DetailItem
              icon={Package}
              label="Product"
              value={row.product?.name ?? "Unknown product"}
            />

            <DetailItem
              icon={Layers}
              label="Variant"
              value={row.variant?.variant_name || "—"}
            />

            <DetailItem
              icon={MapPin}
              label="Location"
              value={row.location?.name || "Unknown location"}
            />

            <DetailItem
              icon={CircleDot}
              label="Location status"
              value={
                row.location?.status
                  ? row.location.status.toLowerCase()
                  : "—"
              }
            />

            <DetailItem
              icon={Ruler}
              label="Unit"
              value={row.unit?.symbol || row.unit?.code || "—"}
            />

            <DetailItem
              icon={Calendar}
              label="Last updated"
              value={formatDate(row.updatedAt)}
              breakAll
            />
          </dl>
        </div>

        {/* Footer */}
        <DialogFooter className="shrink-0 flex-col-reverse gap-2 border-t bg-muted/30 px-5 py-4 sm:flex-row sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className={secondaryButton}
          >
            Close
          </button>

          <button
            type="button"
            onClick={onViewMovements}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            <IconSVG>
              <path d="M4 6h16M4 12h10M4 18h6" />
              <path d="m16 16 2 2 4-4" />
            </IconSVG>
            View movement history
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
