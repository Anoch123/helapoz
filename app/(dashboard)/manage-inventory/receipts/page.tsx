"use client";

import { useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";

import { useStockReceipt } from "@/hooks/use-stock-receipt";

function isValidQuantity(value: string) {
  if (!/^\d{1,14}(\.\d{1,4})?$/.test(value)) {
    return false;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0;
}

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

/* -------------------------------------------------------------------------- */
/* Shared bits                                                                */
/* -------------------------------------------------------------------------- */

function Icon({
  children,
  className = "size-4",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

function Banner({
  tone,
  children,
}: {
  tone: "error" | "success";
  children: ReactNode;
}) {
  const styles =
    tone === "error"
      ? "border-destructive/30 bg-destructive/5 text-destructive"
      : "border-emerald-600/25 bg-emerald-600/5 text-emerald-700 dark:text-emerald-400";

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${styles}`}
    >
      <Icon className="mt-0.5 size-4 shrink-0">
        <circle cx="12" cy="12" r="9" />
        {tone === "error" ? (
          <path d="M12 8v5M12 16.5v.01" />
        ) : (
          <path d="m8.5 12.5 2.5 2.5 4.5-5" />
        )}
      </Icon>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

function Step({
  number,
  title,
  hint,
  isLast = false,
  children,
}: {
  number: number;
  title: string;
  hint?: string;
  isLast?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="flex gap-4">
      <div className="flex flex-col items-center">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white">
          {number}
        </span>
        {!isLast && (
          <span aria-hidden="true" className="mt-2 w-px flex-1 bg-border" />
        )}
      </div>

      <div className={`min-w-0 flex-1 ${isLast ? "" : "pb-8"}`}>
        <h2 className="font-semibold leading-8">{title}</h2>
        {hint && <p className="-mt-1 text-sm text-muted-foreground">{hint}</p>}
        <div className="mt-3">{children}</div>
      </div>
    </section>
  );
}

const inputClass =
  "w-full rounded-md border bg-background px-3 py-2 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/25 disabled:cursor-not-allowed disabled:bg-muted/40 disabled:opacity-60 aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-destructive/20";

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function StockReceiptsPage() {
  const {
    location,
    variants,
    loading,
    submitting,
    error,
    successMessage,
    createReceipt,
  } = useStockReceipt();

  const [search, setSearch] = useState("");
  const [variantId, setVariantId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [referenceType, setReferenceType] = useState("");
  const [referenceId, setReferenceId] = useState("");
  const [notes, setNotes] = useState("");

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

  const availableVariants = useMemo(
    () => variants.filter((variant) => variant.canReceive),
    [variants],
  );

  const filteredVariants = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return availableVariants;

    return availableVariants.filter(
      (variant) =>
        variant.itemName.toLowerCase().includes(term) ||
        variant.variantName.toLowerCase().includes(term) ||
        (variant.sku ?? "").toLowerCase().includes(term),
    );
  }, [availableVariants, search]);

  const quantityIsValid = isValidQuantity(quantity);
  const quantityHasError = quantity.trim() !== "" && !quantityIsValid;

  // What the stock will be once this receipt is saved (in base units).
  const stockAfterReceipt =
    selectedVariant && selectedUnit && quantityIsValid
      ? Number(selectedVariant.currentStock) +
        Number(quantity) * Number(selectedUnit.conversionFactor)
      : null;

  const canSubmit = !submitting && !!variantId && !!unitId && quantityIsValid;

  function handleVariantChange(value: string) {
    setVariantId(value);
    setQuantity("");

    const nextVariant = variants.find((variant) => variant.id === value);

    setUnitId(nextVariant?.units[0]?.id ?? "");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!variantId || !unitId || !isValidQuantity(quantity)) {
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
    return (
      <div
        className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-8"
        aria-busy="true"
      >
        <div className="h-9 w-56 animate-pulse rounded-md bg-muted" />
        <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
          <div className="h-96 animate-pulse rounded-xl border bg-muted/40" />
          <div className="h-64 animate-pulse rounded-xl border bg-muted/40" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-8">
      {/* HEADER */}
      <header>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Stock receipts
        </h1>
        <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
          Record incoming stock at your active inventory location. Received
          quantities are added to what you already have.
        </p>
      </header>

      {error && <Banner tone="error">{error}</Banner>}
      {successMessage && <Banner tone="success">{successMessage}</Banner>}

      {availableVariants.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Icon className="size-6">
              <path d="M21 8 12 3 3 8l9 5 9-5Z" />
              <path d="M3 8v8l9 5 9-5V8" />
              <path d="M12 13v8" />
            </Icon>
          </div>
          <p className="mt-4 font-medium">No products to receive yet</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Only products with purchasable units can be received. Add a
            purchase unit to a product and it will appear here.
          </p>
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
          {/* FORM */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border bg-card p-5 md:p-7"
          >
            {/* 1. PRODUCT */}
            <Step
              number={1}
              title="Choose a product"
              hint="Search by product name, variant or SKU."
            >
              <div className="relative">
                <Icon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </Icon>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search products..."
                  aria-label="Search products"
                  className={`${inputClass} pl-9`}
                />
              </div>

              <div
                role="listbox"
                aria-label="Products"
                className="mt-3 max-h-64 divide-y overflow-y-auto rounded-lg border"
              >
                {filteredVariants.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                    No products match your search.
                  </p>
                ) : (
                  filteredVariants.map((variant) => {
                    const selected = variant.id === variantId;

                    return (
                      <button
                        key={variant.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => handleVariantChange(variant.id)}
                        className={`flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-600 ${
                          selected ? "bg-emerald-500/10" : "hover:bg-muted/50"
                        }`}
                      >
                        <span
                          className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                            selected
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-muted-foreground/30"
                          }`}
                        >
                          {selected && (
                            <Icon className="size-3">
                              <path d="m5 12.5 4.5 4.5L19 7.5" />
                            </Icon>
                          )}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">
                            {variant.itemName}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {variant.variantName}
                          </span>
                        </span>

                        {variant.sku && (
                          <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                            {variant.sku}
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </Step>

            {/* 2. UNIT + QUANTITY */}
            <Step
              number={2}
              title="Enter what you received"
              hint="Use the unit printed on your supplier's delivery."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="receipt-unit"
                    className="text-sm font-medium"
                  >
                    Purchase unit
                  </label>

                  <select
                    id="receipt-unit"
                    value={unitId}
                    onChange={(event) => setUnitId(event.target.value)}
                    required
                    disabled={!selectedVariant}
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
                    <input
                      id="receipt-quantity"
                      type="text"
                      inputMode="decimal"
                      value={quantity}
                      onChange={(event) => setQuantity(event.target.value)}
                      required
                      maxLength={19}
                      disabled={!selectedUnit}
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
                <Icon className="mt-px size-3.5 shrink-0">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 11v5M12 7.5v.01" />
                </Icon>
                {quantityHasError
                  ? "Enter a number greater than 0, with up to 14 digits and 4 decimal places."
                  : selectedUnit
                    ? selectedUnit.isBase
                      ? `Counting in ${selectedUnit.name} (${selectedUnit.symbol}), the base unit. Up to 4 decimal places.`
                      : `1 ${selectedUnit.symbol} = ${selectedUnit.conversionFactor} base units. Up to 4 decimal places.`
                    : "Up to 14 digits and 4 decimal places."}
              </p>
            </Step>

            {/* 3. REFERENCE + NOTES */}
            <Step
              number={3}
              title="Add details"
              hint="Optional. Link this receipt to a document or leave a note."
              isLast
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="receipt-reference-type"
                    className="text-sm font-medium"
                  >
                    Reference type
                  </label>

                  <input
                    id="receipt-reference-type"
                    value={referenceType}
                    onChange={(event) => setReferenceType(event.target.value)}
                    maxLength={100}
                    placeholder="e.g. MANUAL_RECEIPT"
                    className={`${inputClass} font-mono`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="receipt-reference-id"
                    className="text-sm font-medium"
                  >
                    Reference ID
                  </label>

                  <input
                    id="receipt-reference-id"
                    value={referenceId}
                    onChange={(event) => setReferenceId(event.target.value)}
                    maxLength={36}
                    placeholder="UUID"
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>

              <div className="mt-4 space-y-1.5">
                <label
                  htmlFor="receipt-notes"
                  className="text-sm font-medium"
                >
                  Notes
                </label>

                <textarea
                  id="receipt-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  rows={3}
                  maxLength={1000}
                  placeholder="e.g. Delivered by Acme Supplies, invoice 1042"
                  className={`${inputClass} resize-none`}
                />
                <p className="text-right text-xs tabular-nums text-muted-foreground">
                  {notes.length}/1000
                </p>
              </div>
            </Step>

            <div className="mt-6 flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                The received quantity is added to current stock at this
                location.
              </p>

              <button
                type="submit"
                disabled={!canSubmit}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  "Processing..."
                ) : (
                  <>
                    <Icon>
                      <path d="M12 4v11" />
                      <path d="m7 10 5 5 5-5" />
                      <path d="M5 20h14" />
                    </Icon>
                    Receive stock
                  </>
                )}
              </button>
            </div>
          </form>

          {/* SIDE PANEL */}
          <aside className="space-y-4 lg:sticky lg:top-6">
            {location && (
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-green-500 p-5 text-white shadow-lg ring-1 ring-emerald-400/40">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -top-14 size-44 rounded-full bg-white/10"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:20px_20px]"
                />

                <div className="relative">
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium ring-1 ring-white/25 backdrop-blur-md">
                    <span className="size-2 rounded-full bg-lime-200" />
                    Receiving stock at
                  </span>

                  <p className="mt-3 text-xl font-semibold tracking-tight">
                    {location.name}
                  </p>
                  <span className="mt-2 inline-block rounded-md bg-black/20 px-2 py-0.5 font-mono text-xs">
                    {location.location_code}
                  </span>
                </div>
              </div>
            )}

            <div className="rounded-xl border bg-card p-5">
              <h2 className="text-sm font-semibold">Stock overview</h2>

              {selectedVariant ? (
                <div className="mt-4 space-y-4">
                  <div>
                    <p className="font-medium">{selectedVariant.itemName}</p>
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
                      Current stock at {location?.name ?? "active location"}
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
                  <p className="text-sm font-medium">Nothing selected yet</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Pick a product to see its current stock here.
                  </p>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}