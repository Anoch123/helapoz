
"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Check } from "lucide-react";

import { OpeningStockStep } from "@/components/widgets/inventory-management/opening-stock/opening-stock-step";
import VariantPicker from "@/components/widgets/inventory-management/stock-adjustment/components/variant-picker";
import { OpeningStockLocationCard } from "@/components/widgets/inventory-management/opening-stock/opening-stock-location-card";
import { OpeningStockSummary } from "@/components/widgets/inventory-management/opening-stock/opening-stock-summary";
import { Can } from "@/components/widgets/auth/access-control";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import {
  HELAPOZ_PERMISSIONS,
  inputClass,
} from "@/lib/constants/helper-constants";

import { useOpeningStock } from "@/hooks/use-opening-stock";
import type { OpeningStockFieldErrors } from "@/hooks/use-opening-stock";

type OpeningStockHook = ReturnType<typeof useOpeningStock>;

type OpeningStockFormProps = Pick<
  OpeningStockHook,
  "location" | "variants" | "isSubmitting" | "createOpeningStock"
>;

export function OpeningStockForm({
  location,
  variants,
  isSubmitting,
  createOpeningStock,
}: OpeningStockFormProps) {
  const [variantId, setVariantId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [notes, setNotes] = useState("");

  const [errors, setErrors] = useState<OpeningStockFieldErrors>({});

  const availableVariants = variants.filter(
    (variant) => variant.canSetOpeningStock,
  );

  const selectedVariant = variants.find(
    (variant) => variant.id === variantId,
  );

  const selectedUnit = selectedVariant?.units.find(
    (unit) => unit.id === unitId,
  );

  const baseUnit = selectedVariant?.units.find(
    (unit) => unit.isBase,
  );

  const numericQuantity = Number(quantity);

  const quantityIsValid =
    quantity.trim() !== "" &&
    Number.isFinite(numericQuantity) &&
    numericQuantity > 0;

  const baseEquivalent =
    selectedUnit && !selectedUnit.isBase && quantityIsValid
      ? numericQuantity * Number(selectedUnit.conversionFactor)
      : null;

  function clearFieldError(field: keyof OpeningStockFieldErrors) {
    setErrors((current) => {
      if (!current[field]) return current;

      const updated = { ...current };
      delete updated[field];

      return updated;
    });
  }

  function handleVariantChange(id: string) {
    setVariantId(id);

    const variant = variants.find((item) => item.id === id);
    const base = variant?.units.find((unit) => unit.isBase);

    setUnitId(base?.id ?? "");
    setQuantity("");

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

    const result = await createOpeningStock({
      variantId,
      unitId,
      quantity: quantity.trim(),
      notes: notes.trim() || undefined,
    });

    if (!result.success) {
      setErrors(result.fieldErrors ?? {});
      return;
    }

    setVariantId("");
    setUnitId("");
    setQuantity("");
    setNotes("");
    setErrors({});
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
      {/* OPENING STOCK FORM */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-xl border bg-card p-5 md:p-7"
      >
        {/* STEP 1: PRODUCT */}
        <Can permissions={HELAPOZ_PERMISSIONS.INVENTORY_OPENING_VIEW}>
          <OpeningStockStep
            number={1}
            title="Choose a product"
            hint="Search and select the product or variant."
          >
            {availableVariants.length > 0 ? (
              <VariantPicker
                variants={availableVariants}
                value={variantId}
                disabled={isSubmitting}
                onChange={handleVariantChange}
              />
            ) : (
              <div className="rounded-lg border border-dashed px-4 py-8 text-center">
                <p className="text-sm font-medium">
                  No products available
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  There are no products available for opening stock at this
                  location.
                </p>
              </div>
            )}

            {errors.variantId && (
              <p className="mt-1.5 text-xs text-destructive">
                {errors.variantId}
              </p>
            )}
          </OpeningStockStep>
        </Can>

        {/* STEP 2: UNIT AND QUANTITY */}
        <OpeningStockStep
          number={2}
          title="Enter the quantity"
          hint="Count what is physically on the shelf."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {/* UNIT */}
            <div className="space-y-1.5">
              <label htmlFor="unit" className="text-sm font-medium">
                Unit
              </label>

              <select
                id="unit"
                value={unitId}
                onChange={(event) => handleUnitChange(event.target.value)}
                disabled={!selectedVariant || isSubmitting}
                aria-invalid={!!errors.unitId}
                aria-describedby={errors.unitId ? "unit-error" : undefined}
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
                <p id="unit-error" className="text-xs text-destructive">
                  {errors.unitId}
                </p>
              )}
            </div>

            {/* QUANTITY */}
            <div className="space-y-1.5">
              <label htmlFor="quantity" className="text-sm font-medium">
                Quantity
              </label>

              <div className="relative">
                <Input
                  id="quantity"
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={quantity}
                  onChange={(event) => {
                    setQuantity(event.target.value);
                    clearFieldError("quantity");
                  }}
                  placeholder="0"
                  disabled={!selectedUnit || isSubmitting}
                  aria-invalid={!!errors.quantity}
                  aria-describedby={
                    errors.quantity ? "quantity-error" : undefined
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
                <p id="quantity-error" className="text-xs text-destructive">
                  {errors.quantity}
                </p>
              )}
            </div>
          </div>

          {selectedUnit && (
            <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
              <span className="mt-px shrink-0">ⓘ</span>

              {selectedUnit.isBase
                ? `Counting in ${selectedUnit.name} (${selectedUnit.symbol}), the base unit.`
                : `1 ${selectedUnit.symbol} = ${selectedUnit.conversionFactor} base units.`}
            </p>
          )}
        </OpeningStockStep>

        {/* STEP 3: NOTES */}
        <OpeningStockStep
          number={3}
          title="Add a note"
          hint="Optional information about this opening stock entry."
        >
          <Textarea
            id="notes"
            value={notes}
            onChange={(event) => {
              setNotes(event.target.value);
              clearFieldError("notes");
            }}
            rows={3}
            maxLength={1000}
            disabled={isSubmitting}
            placeholder="e.g. Counted on 1 Dec before opening"
            aria-invalid={!!errors.notes}
            aria-describedby={errors.notes ? "notes-error" : undefined}
            className={`${inputClass} resize-none ${
              errors.notes
                ? "border-destructive focus-visible:ring-destructive"
                : ""
            }`}
          />

          {errors.notes && (
            <p id="notes-error" className="mt-1 text-xs text-destructive">
              {errors.notes}
            </p>
          )}

          <p className="mt-1 text-right text-xs tabular-nums text-muted-foreground">
            {notes.length}/1000
          </p>
        </OpeningStockStep>

        {/* SUBMIT */}
        <div className="mt-2 flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            Opening stock is added to your inventory as the starting balance.
          </p>

          <Can permissions={HELAPOZ_PERMISSIONS.INVENTORY_OPENING_MANAGE}>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? (
                "Saving..."
              ) : (
                <>
                  <Check className="size-4" />
                  Record opening stock
                </>
              )}
            </button>
          </Can>
        </div>
      </form>

      {/* SIDE PANEL */}
      <aside className="space-y-4 lg:sticky lg:top-6">
        {location && (
          <OpeningStockLocationCard
            name={location.name}
            locationCode={location.location_code}
          />
        )}

        <OpeningStockSummary
          selectedVariant={selectedVariant}
          selectedUnit={selectedUnit}
          baseUnit={baseUnit}
          quantityIsValid={quantityIsValid}
          numericQuantity={numericQuantity}
          baseEquivalent={baseEquivalent}
        />
      </aside>
    </div>
  );
}
