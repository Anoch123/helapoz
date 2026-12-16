
"use client";

import { StockReceiptUnit, StockReceiptVariant } from "@/lib/types/helper.type";

type StockReceiptSummaryProps = {
  selectedVariant: StockReceiptVariant | undefined;
  selectedUnit: StockReceiptUnit | undefined;
  baseUnit: StockReceiptUnit | undefined;
  locationName?: string;
  quantity: string;
  quantityIsValid: boolean;
  stockAfterReceipt: number | null;
};

function formatStock(value: string | number) {
  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    return "0";
  }

  return parsed.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  });
}

export function StockReceiptSummary({
  selectedVariant,
  selectedUnit,
  baseUnit,
  locationName,
  quantity,
  quantityIsValid,
  stockAfterReceipt,
}: StockReceiptSummaryProps) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <h2 className="text-sm font-semibold">Stock overview</h2>

      {selectedVariant ? (
        <div className="mt-4 space-y-4">
          <div>
            <p className="font-medium">
              {selectedVariant.itemName}
            </p>

            <p className="text-sm text-muted-foreground">
              {selectedVariant.variantName}
            </p>

            {selectedVariant.sku && (
              <span className="mt-2 inline-block rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                {selectedVariant.sku}
              </span>
            )}
          </div>

          <div className="rounded-lg bg-muted/50 p-4">
            <p className="text-xs text-muted-foreground">
              Current stock at {locationName ?? "active location"}
            </p>

            <p className="mt-1 text-2xl font-semibold tabular-nums">
              {formatStock(selectedVariant.currentStock)}

              {baseUnit && (
                <span className="ml-1.5 text-sm font-medium text-muted-foreground">
                  {baseUnit.symbol}
                </span>
              )}
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              {baseUnit
                ? `Base unit: ${baseUnit.name} (${baseUnit.symbol})`
                : "Shown in the product's base unit."}
            </p>
          </div>

          <div className="rounded-lg bg-emerald-500/10 p-4">
            <p className="text-xs text-emerald-700 dark:text-emerald-400">
              Stock after this receipt
            </p>

            <p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
              {stockAfterReceipt !== null
                ? formatStock(stockAfterReceipt)
                : "—"}

              {stockAfterReceipt !== null && baseUnit && (
                <span className="ml-1.5 text-sm font-medium">
                  {baseUnit.symbol}
                </span>
              )}
            </p>

            {selectedUnit &&
              !selectedUnit.isBase &&
              quantityIsValid && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Adding {formatStock(quantity)} {selectedUnit.symbol}
                  {" = "}
                  {formatStock(
                    Number(quantity) *
                      Number(selectedUnit.conversionFactor),
                  )}{" "}
                  {baseUnit?.symbol ?? "base units"}
                </p>
              )}
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-lg border border-dashed px-4 py-8 text-center">
          <p className="text-sm font-medium">
            Nothing selected yet
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            Pick a product to see its current stock here.
          </p>
        </div>
      )}
    </div>
  );
}
