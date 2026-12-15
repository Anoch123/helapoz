
"use client";

import type {
  OpeningStockUnit,
  OpeningStockVariant,
} from "@/hooks/use-opening-stock";

interface OpeningStockSummaryProps {
  selectedVariant: OpeningStockVariant | undefined;
  selectedUnit: OpeningStockUnit | undefined;
  baseUnit: OpeningStockUnit | undefined;
  quantityIsValid: boolean;
  numericQuantity: number;
  baseEquivalent: number | null;
}

export function OpeningStockSummary({
  selectedVariant,
  selectedUnit,
  baseUnit,
  quantityIsValid,
  numericQuantity,
  baseEquivalent,
}: OpeningStockSummaryProps) {
  return (
    <section className="rounded-xl border bg-card p-5">
      <h2 className="text-sm font-semibold">Summary</h2>

      {selectedVariant ? (
        <dl className="mt-4 space-y-3 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Product</dt>
            <dd className="mt-0.5 font-medium">
              {selectedVariant.itemName}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-muted-foreground">Variant</dt>
            <dd className="mt-0.5 font-medium">
              {selectedVariant.variantName}
            </dd>
          </div>

          {selectedVariant.sku && (
            <div>
              <dt className="text-xs text-muted-foreground">SKU</dt>
              <dd className="mt-0.5 font-mono text-xs font-medium">
                {selectedVariant.sku}
              </dd>
            </div>
          )}

          <div className="rounded-lg bg-emerald-500/10 p-4">
            <dt className="text-xs text-emerald-700 dark:text-emerald-400">
              Opening quantity
            </dt>

            <dd className="mt-1 text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
              {quantityIsValid ? numericQuantity : "—"}

              {selectedUnit && quantityIsValid && (
                <span className="ml-1.5 text-sm font-medium">
                  {selectedUnit.symbol}
                </span>
              )}
            </dd>

            {baseEquivalent !== null && baseUnit && (
              <p className="mt-1 text-xs text-muted-foreground">
                = {baseEquivalent} {baseUnit.symbol} in base units
              </p>
            )}
          </div>
        </dl>
      ) : (
        <div className="mt-4 rounded-lg border border-dashed px-4 py-8 text-center">
          <p className="text-sm font-medium">Nothing selected yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Pick a product to see your entry here.
          </p>
        </div>
      )}
    </section>
  );
}
