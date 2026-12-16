"use client";

import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ArrowDownToLine, PackageOpen, SlidersHorizontal } from "lucide-react";

import { useStockReceipt } from "@/hooks/use-stock-receipt";

import {
  PageContainer,
  PageHeader,
} from "@/components/widgets/layouts/page-kit";
import { PageSkeleton } from "@/components/widgets/layouts/page-skeleton";

import VariantPicker from "@/components/widgets/inventory-management/stock-adjustment/components/variant-picker";

import { Input } from "@/components/ui/input";
import { inputClass } from "@/lib/constants/helper-constants";
import { StockReceiptStep } from "@/components/widgets/inventory-management/inventory-receipt/stock-receipt-step";
import { StockReceiptDetails } from "@/components/widgets/inventory-management/inventory-receipt/stock-receipt-details";
import { StockReceiptLocationCard } from "@/components/widgets/inventory-management/inventory-receipt/stock-receipt-location-card";
import { StockReceiptSummary } from "@/components/widgets/inventory-management/inventory-receipt/stock-receipt-summary";
import { Can } from "@/components/widgets/auth/access-control";

const QUANTITY_PATTERN = /^\d{1,14}(\.\d{1,4})?$/;

const INVENTORY_RECEIPTS_PERMISSIONS = {
  VIEW: "inventory.receipts.view",
  ADD: "inventory.receipts.add",
} as const;

function isValidQuantity(value: string) {
  if (!QUANTITY_PATTERN.test(value)) {
    return false;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) && parsed > 0;
}

export default function StockReceiptsManagmentPage() {
  const { location, variants, loading, submitting, createReceipt } =
    useStockReceipt();

  const [variantId, setVariantId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [quantity, setQuantity] = useState("");

  const [referenceType, setReferenceType] = useState("");
  const [referenceId, setReferenceId] = useState("");
  const [notes, setNotes] = useState("");

  const availableVariants = useMemo(
    () => variants.filter((variant) => variant.canReceive),
    [variants],
  );

  // Adapt receipt variants to the generic VariantPicker shape.
  // The original receipt variant data is preserved.
  const pickerVariants = useMemo(
    () =>
      availableVariants.map((variant) => {
        const baseUnit = variant.units.find((unit) => unit.isBase);

        return {
          ...variant,
          baseUnit: baseUnit
            ? {
                name: baseUnit.name,
                symbol: baseUnit.symbol,
              }
            : null,
        };
      }),
    [availableVariants],
  );

  const selectedVariant = useMemo(
    () => variants.find((variant) => variant.id === variantId),
    [variants, variantId],
  );

  const selectedUnit = useMemo(
    () => selectedVariant?.units.find((unit) => unit.id === unitId),
    [selectedVariant, unitId],
  );

  const baseUnit = useMemo(
    () => selectedVariant?.units.find((unit) => unit.isBase),
    [selectedVariant],
  );

  const quantityIsValid = isValidQuantity(quantity);
  const quantityHasError = quantity.trim() !== "" && !quantityIsValid;

  // Calculate the expected balance in base units.
  const stockAfterReceipt =
    selectedVariant && selectedUnit && quantityIsValid
      ? Number(selectedVariant.currentStock) +
        Number(quantity) * Number(selectedUnit.conversionFactor)
      : null;

  const canSubmit = !submitting && !!variantId && !!unitId && quantityIsValid;

  function handleVariantChange(id: string) {
    setVariantId(id);
    setQuantity("");

    const nextVariant = variants.find((variant) => variant.id === id);

    // Preserve the existing receipt behavior:
    // select the first available unit by default.
    setUnitId(nextVariant?.units[0]?.id ?? "");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit) {
      return;
    }

    const result = await createReceipt({
      variantId,
      unitId,
      quantity: quantity.trim(),
      referenceType: referenceType.trim() || null,
      referenceId: referenceId.trim() || null,
      notes: notes.trim() || null,
    });

    if (result.success) {
      setQuantity("");
      setReferenceType("");
      setReferenceId("");
      setNotes("");
    }
  }

  if (loading) {
    return <PageSkeleton />;
  }

  return (
    <PageContainer>
      <PageHeader
        icon={SlidersHorizontal}
        title="Stock receipts"
        description="Record incoming stock at your active inventory location. Received quantities are added to what you already have."
      />

      {availableVariants.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <PackageOpen className="size-6" />
          </div>

          <p className="mt-4 font-medium">No products to receive yet</p>

          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Only products with purchasable units can be received. Add a purchase
            unit to a product and it will appear here.
          </p>
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
          {/* RECEIPT FORM */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border bg-card p-5 md:p-7"
          >
            {/* STEP 1: PRODUCT */}
            <Can permissions={INVENTORY_RECEIPTS_PERMISSIONS.ADD}>
              <StockReceiptStep
                number={1}
                title="Choose a product"
                hint="Search and select the product or variant."
              >
                <VariantPicker
                  variants={pickerVariants}
                  value={variantId}
                  disabled={submitting}
                  onChange={handleVariantChange}
                />
              </StockReceiptStep>
            </Can>

            {/* STEP 2: UNIT AND QUANTITY */}
            <StockReceiptStep
              number={2}
              title="Enter what you received"
              hint="Use the unit printed on your supplier's delivery."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="receipt-unit" className="text-sm font-medium">
                    Purchase unit
                  </label>

                  <select
                    id="receipt-unit"
                    value={unitId}
                    onChange={(event) => {
                      setUnitId(event.target.value);
                      setQuantity("");
                    }}
                    required
                    disabled={!selectedVariant || submitting}
                    className={inputClass}
                  >
                    <option value="">
                      {selectedVariant
                        ? "Select unit"
                        : "Choose a product first"}
                    </option>

                    {selectedVariant?.units.map((unit) => (
                      <option key={unit.id} value={unit.id}>
                        {unit.name} ({unit.symbol})
                        {unit.isBase ? " — base unit" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="receipt-quantity"
                    className="text-sm font-medium"
                  >
                    Received quantity
                  </label>

                  <div className="relative">
                    <Input
                      id="receipt-quantity"
                      type="text"
                      inputMode="decimal"
                      value={quantity}
                      onChange={(event) => setQuantity(event.target.value)}
                      required
                      maxLength={19}
                      disabled={!selectedUnit || submitting}
                      placeholder="0"
                      aria-invalid={quantityHasError}
                      aria-describedby="receipt-quantity-help"
                      className={`${inputClass} ${selectedUnit ? "pr-14" : ""}`}
                    />

                    {selectedUnit && (
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                        {selectedUnit.symbol}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <p
                id="receipt-quantity-help"
                className={`mt-3 flex items-start gap-2 text-xs ${
                  quantityHasError
                    ? "text-destructive"
                    : "text-muted-foreground"
                }`}
              >
                <span className="mt-px shrink-0">ⓘ</span>

                {quantityHasError
                  ? "Enter a number greater than 0, with up to 14 digits and 4 decimal places."
                  : selectedUnit
                    ? selectedUnit.isBase
                      ? `Counting in ${selectedUnit.name} (${selectedUnit.symbol}), the base unit. Up to 4 decimal places.`
                      : `1 ${selectedUnit.symbol} = ${selectedUnit.conversionFactor} base units. Up to 4 decimal places.`
                    : "Up to 14 digits and 4 decimal places."}
              </p>
            </StockReceiptStep>

            {/* STEP 3: REFERENCE AND NOTES */}
            <StockReceiptStep
              number={3}
              title="Add details"
              hint="Optional. Link this receipt to a document or leave a note."
              isLast
            >
              <StockReceiptDetails
                referenceType={referenceType}
                referenceId={referenceId}
                notes={notes}
                disabled={submitting}
                onReferenceTypeChange={setReferenceType}
                onReferenceIdChange={setReferenceId}
                onNotesChange={setNotes}
              />
            </StockReceiptStep>

            {/* SUBMIT */}
            <div className="mt-6 flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                The received quantity is added to current stock at this
                location.
              </p>

              <Can permissions={INVENTORY_RECEIPTS_PERMISSIONS.ADD}>
                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    "Processing..."
                  ) : (
                    <>
                      <ArrowDownToLine className="size-4" />
                      Receive stock
                    </>
                  )}
                </button>
              </Can>
            </div>
          </form>

          {/* SIDE PANEL */}
          <aside className="space-y-4 lg:sticky lg:top-6">
            {location && (
              <StockReceiptLocationCard
                name={location.name}
                locationCode={location.location_code}
              />
            )}

            <StockReceiptSummary
              selectedVariant={selectedVariant}
              selectedUnit={selectedUnit}
              baseUnit={baseUnit}
              locationName={location?.name}
              quantity={quantity}
              quantityIsValid={quantityIsValid}
              stockAfterReceipt={stockAfterReceipt}
            />
          </aside>
        </div>
      )}
    </PageContainer>
  );
}
