
"use client";

import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ArrowDownToLine } from "lucide-react";

import VariantPicker from "@/components/widgets/inventory-management/stock-adjustment/components/variant-picker";
import { Input } from "@/components/ui/input";

import { HELAPOZ_PERMISSIONS, inputClass } from "@/lib/constants/helper-constants";
import { Can } from "@/components/widgets/auth/access-control";

import { StockReceiptStep } from "@/components/widgets/inventory-management/inventory-receipt/stock-receipt-step";
import { StockReceiptDetails } from "@/components/widgets/inventory-management/inventory-receipt/stock-receipt-details";
import { StockReceiptLocationCard } from "@/components/widgets/inventory-management/inventory-receipt/stock-receipt-location-card";
import { StockReceiptSummary } from "@/components/widgets/inventory-management/inventory-receipt/stock-receipt-summary";

import {
  useStockReceipt,
  type StockReceiptFieldErrors,
} from "@/hooks/use-stock-receipt";

import type {
  StockReceiptLocation,
  StockReceiptVariant,
} from "@/lib/types/helper.type";

const QUANTITY_PATTERN = /^\d{1,14}(\.\d{1,4})?$/;

type StockReceiptFormProps = {
  location: StockReceiptLocation | null;
  variants: StockReceiptVariant[];
  submitting: boolean;
  createReceipt: ReturnType<typeof useStockReceipt>["createReceipt"];
};

function isValidQuantity(value: string) {
  if (!QUANTITY_PATTERN.test(value)) {
    return false;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) && parsed > 0;
}

export function StockReceiptForm({
  location,
  variants,
  submitting,
  createReceipt,
}: StockReceiptFormProps) {
  const [variantId, setVariantId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [quantity, setQuantity] = useState("");

  const [referenceType, setReferenceType] = useState("");
  const [referenceId, setReferenceId] = useState("");
  const [notes, setNotes] = useState("");

  const [errors, setErrors] = useState<StockReceiptFieldErrors>({});

  const availableVariants = useMemo(
    () => variants.filter((variant) => variant.canReceive),
    [variants],
  );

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

  const stockAfterReceipt =
    selectedVariant && selectedUnit && quantityIsValid
      ? Number(selectedVariant.currentStock) +
        Number(quantity) * Number(selectedUnit.conversionFactor)
      : null;

  function clearFieldError(field: keyof StockReceiptFieldErrors) {
    setErrors((current) => {
      if (!current[field]) return current;

      const updated = { ...current };
      delete updated[field];

      return updated;
    });
  }

  function handleVariantChange(id: string) {
    setVariantId(id);
    setQuantity("");

    const nextVariant = variants.find((variant) => variant.id === id);

    // Preserve the existing behavior of selecting the first available unit.
    setUnitId(nextVariant?.units[0]?.id ?? "");

    setErrors((current) => ({
      ...current,
      variantId: undefined,
      unitId: undefined,
      quantity: undefined,
    }));
  }

  function handleUnitChange(id: string) {
    setUnitId(id);
    setQuantity("");

    clearFieldError("unitId");
    clearFieldError("quantity");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const result = await createReceipt({
      variantId,
      unitId,
      quantity: quantity.trim(),
      referenceType: referenceType.trim() || null,
      referenceId: referenceId.trim() || null,
      notes: notes.trim() || null,
    });

    if (!result.success) {
      if (result.fieldErrors) {
        setErrors(result.fieldErrors);
      }

      return;
    }

    setQuantity("");
    setReferenceType("");
    setReferenceId("");
    setNotes("");
    setErrors({});
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
      {/* RECEIPT FORM */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-xl border bg-card p-5 md:p-7"
      >
        {/* STEP 1: PRODUCT */}
        <Can permissions={HELAPOZ_PERMISSIONS.INVENTORY_RECEIPTS_ADD}>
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

            {errors.variantId && (
              <p className="mt-1.5 text-xs text-destructive">
                {errors.variantId}
              </p>
            )}
          </StockReceiptStep>
        </Can>

        {/* STEP 2: UNIT AND QUANTITY */}
        <StockReceiptStep
          number={2}
          title="Enter what you received"
          hint="Use the unit printed on your supplier's delivery."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {/* PURCHASE UNIT */}
            <div className="space-y-1.5">
              <label htmlFor="receipt-unit" className="text-sm font-medium">
                Purchase unit
              </label>

              <select
                id="receipt-unit"
                value={unitId}
                onChange={(event) => handleUnitChange(event.target.value)}
                disabled={!selectedVariant || submitting}
                aria-invalid={!!errors.unitId}
                aria-describedby={
                  errors.unitId ? "receipt-unit-error" : undefined
                }
                className={`${inputClass} ${
                  errors.unitId
                    ? "border-destructive focus-visible:ring-destructive"
                    : ""
                }`}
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

              {errors.unitId && (
                <p id="receipt-unit-error" className="text-xs text-destructive">
                  {errors.unitId}
                </p>
              )}
            </div>

            {/* QUANTITY */}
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
                  onChange={(event) => {
                    setQuantity(event.target.value);
                    clearFieldError("quantity");
                  }}
                  maxLength={19}
                  disabled={!selectedUnit || submitting}
                  placeholder="0"
                  aria-invalid={!!errors.quantity}
                  aria-describedby={
                    errors.quantity
                      ? "receipt-quantity-error"
                      : "receipt-quantity-help"
                  }
                  className={`${inputClass} ${
                    selectedUnit ? "pr-14" : ""
                  } ${
                    errors.quantity
                      ? "border-destructive focus-visible:ring-destructive"
                      : ""
                  }`}
                />

                {selectedUnit && (
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                    {selectedUnit.symbol}
                  </span>
                )}
              </div>

              {errors.quantity && (
                <p
                  id="receipt-quantity-error"
                  className="text-xs text-destructive"
                >
                  {errors.quantity}
                </p>
              )}
            </div>
          </div>

          <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
            <span className="mt-px shrink-0">ⓘ</span>

            {selectedUnit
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
            onReferenceTypeChange={(value) => {
              setReferenceType(value);
              clearFieldError("referenceType");
            }}
            onReferenceIdChange={(value) => {
              setReferenceId(value);
              clearFieldError("referenceId");
            }}
            onNotesChange={(value) => {
              setNotes(value);
              clearFieldError("notes");
            }}
          />

          {errors.referenceType && (
            <p className="mt-1 text-xs text-destructive">
              {errors.referenceType}
            </p>
          )}

          {errors.referenceId && (
            <p className="mt-1 text-xs text-destructive">
              {errors.referenceId}
            </p>
          )}

          {errors.notes && (
            <p className="mt-1 text-xs text-destructive">
              {errors.notes}
            </p>
          )}
        </StockReceiptStep>

        {/* SUBMIT */}
        <div className="mt-6 flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            The received quantity is added to current stock at this location.
          </p>

          <Can permissions={HELAPOZ_PERMISSIONS.INVENTORY_RECEIPTS_ADD}>
            <button
              type="submit"
              disabled={submitting}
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
  );
}
