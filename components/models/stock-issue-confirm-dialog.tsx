
"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { StockIssueLocation } from "@/hooks/use-stock-issue";
import { IconSVG } from "@/components/widgets/layouts/page-kit";
import { formatNumber } from "@/lib/utils/helper-functions";

export type StockIssueConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  submitting: boolean;
  location: StockIssueLocation | null;
  itemName: string | undefined;
  variantName: string | undefined;
  quantity: string;
  quantityIsValid: boolean;
  unitSymbol: string | undefined;
  baseEquivalent: number | null;
  baseUnitSymbol: string | undefined;
  reasonLabel: string | undefined;
  referenceId: string;
  notes: string;
  onConfirm: () => void;
};

export default function StockIssueConfirmDialog({
  open,
  onOpenChange,
  submitting,
  location,
  itemName,
  variantName,
  quantity,
  quantityIsValid,
  unitSymbol,
  baseEquivalent,
  baseUnitSymbol,
  reasonLabel,
  referenceId,
  notes,
  onConfirm,
}: StockIssueConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogHeader className="flex-row items-center gap-4 space-y-0 border-b bg-muted/40 px-6 py-5 text-left">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive ring-1 ring-destructive/20">
            <IconSVG className="size-5">
              <path d="M12 3 2.5 20h19L12 3Z" />
              <path d="M12 10v4M12 17v.01" />
            </IconSVG>
          </div>

          <div className="space-y-1">
            <DialogTitle className="text-lg leading-none">
              Issue this stock?
            </DialogTitle>

            <DialogDescription>
              {location
                ? `This will remove the stock from ${location.name}.`
                : "This will remove the stock from your active location."}
            </DialogDescription>
          </div>
        </DialogHeader>

        <div className="space-y-3 px-6 py-5">
          {itemName && (
            <div className="rounded-lg border p-3">
              <p className="font-medium">{itemName}</p>
              <p className="text-sm text-muted-foreground">
                {variantName}
              </p>
            </div>
          )}

          <div className="rounded-lg bg-destructive/10 p-4">
            <p className="text-xs text-destructive">
              Quantity leaving
            </p>

            <p className="mt-1 text-2xl font-semibold tabular-nums text-destructive">
              −{quantityIsValid ? formatNumber(Number(quantity)) : "0"}
              {unitSymbol && (
                <span className="ml-1.5 text-sm font-medium">
                  {unitSymbol}
                </span>
              )}
            </p>

            {baseEquivalent !== null && (
              <p className="mt-1 text-xs text-muted-foreground">
                = {formatNumber(baseEquivalent)}{" "}
                {baseUnitSymbol ?? "base units"}
              </p>
            )}
          </div>

          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Reason</dt>
              <dd className="font-medium">{reasonLabel}</dd>
            </div>

            {referenceId.trim() && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Reference</dt>
                <dd className="truncate font-mono text-xs">
                  {referenceId.trim()}
                </dd>
              </div>
            )}

            {notes.trim() && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Notes</dt>
                <dd className="line-clamp-2 text-right">
                  {notes.trim()}
                </dd>
              </div>
            )}
          </dl>
        </div>

        <DialogFooter className="border-t bg-muted/40 px-6 py-4 sm:items-center sm:justify-end">
          <Button
            type="button"
            variant="ghost"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>

          <Button
            type="button"
            disabled={submitting}
            onClick={onConfirm}
            className="min-w-32 bg-emerald-600 text-white hover:bg-emerald-700"
          >
            {submitting ? "Processing..." : "Confirm issue"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
