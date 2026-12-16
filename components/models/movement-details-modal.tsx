
"use client";

import type { StockMovementRow } from "@/hooks/use-inventory-reports";
import { secondaryButton } from "@/lib/constants/helper-constants";
import { INCOMING_TYPES, MOVEMENT_LABELS } from "@/lib/types/helper.type";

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
  FileText,
  Layers,
  Mail,
  MapPin,
  Package,
  Ruler,
} from "lucide-react";

interface MovementDetailsModalProps {
  row: StockMovementRow;
  onClose: () => void;
}

export function MovementDetailsModal({
  row,
  onClose,
}: MovementDetailsModalProps) {
  const unit = getUnitLabel(row);
  const change = Number(row.quantityDelta);

  const incoming = (INCOMING_TYPES as readonly string[]).includes(
    row.movementType,
  );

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

          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <CodeChip>{row.variant?.sku || "No SKU"}</CodeChip>

            <span
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
                incoming
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "bg-orange-500/10 text-orange-700 dark:text-orange-400"
              }`}
            >
              <span className="size-1.5 rounded-full bg-current" />
              {MOVEMENT_LABELS[row.movementType] || row.movementType}
            </span>
          </div>
        </DialogHeader>

        {/* Content */}
        <div className="space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Quantity change */}
          <div
            className={`rounded-xl p-5 text-center ${
              change > 0
                ? "bg-emerald-500/10"
                : change < 0
                  ? "bg-destructive/10"
                  : "bg-muted"
            }`}
          >
            <p className="text-xs text-muted-foreground">
              Quantity change
            </p>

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

          {/* Before and after */}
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
              <IconSVG>
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
              </IconSVG>
            </span>

            <div className="flex-1 rounded-xl border p-3 text-center">
              <p className="text-xs text-muted-foreground">After</p>

              <p className="mt-1 text-xl font-semibold tabular-nums">
                {formatQuantity(row.quantityAfter)}
              </p>
            </div>
          </div>

          {/* Movement information */}
          <dl className="grid gap-4 border-t pt-5 sm:grid-cols-2">
            <DetailItem
              icon={Mail}
              label="Date"
              value={formatDate(row.createdAt)}
              breakAll
            />

            <DetailItem
              icon={MapPin}
              label="Location"
              value={row.location?.name || "Unknown location"}
            />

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
              icon={Ruler}
              label="Unit"
              value={row.unit?.symbol || row.unit?.code || "—"}
            />

            <DetailItem
              icon={FileText}
              label="Reference type"
              value={row.referenceType || "—"}
              breakAll
            />
          </dl>

          {/* Notes */}
          <div>
            <p className="text-xs text-muted-foreground">Notes</p>

            <p className="mt-1 whitespace-pre-wrap rounded-lg border bg-muted/30 px-3 py-2.5 text-sm">
              {row.notes || "No notes were added to this movement."}
            </p>
          </div>
        </div>

        {/* Footer */}
        <DialogFooter className="shrink-0 border-t bg-muted/30 px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className={secondaryButton}
          >
            Close
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
