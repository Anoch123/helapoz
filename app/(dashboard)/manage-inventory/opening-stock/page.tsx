"use client";

import { useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";

import { useOpeningStock } from "@/hooks/use-opening-stock";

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
  children,
}: {
  number: number;
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex gap-4">
      <div className="flex flex-col items-center">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white">
          {number}
        </span>
        <span
          aria-hidden="true"
          className="mt-2 w-px flex-1 bg-border last:hidden"
        />
      </div>

      <div className="min-w-0 flex-1 pb-8">
        <h2 className="font-semibold leading-8">{title}</h2>
        {hint && <p className="-mt-1 text-sm text-muted-foreground">{hint}</p>}
        <div className="mt-3">{children}</div>
      </div>
    </section>
  );
}

const inputClass =
  "w-full rounded-md border bg-background px-3 py-2 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/25 disabled:cursor-not-allowed disabled:bg-muted/40 disabled:opacity-60";

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function OpeningStockPage() {
  const {
    location,
    variants,
    isLoading,
    isSubmitting,
    error,
    successMessage,
    createOpeningStock,
  } = useOpeningStock();

  const [search, setSearch] = useState("");
  const [variantId, setVariantId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [notes, setNotes] = useState("");

  const selectedVariant = variants.find((variant) => variant.id === variantId);

  const selectedUnit = selectedVariant?.units.find(
    (unit) => unit.id === unitId,
  );

  const baseUnit = selectedVariant?.units.find((unit) => unit.isBase);

  const filteredVariants = useMemo(() => {
    const term = search.trim().toLowerCase();

    return variants.filter((variant) => {
      if (!variant.canSetOpeningStock) return false;

      return (
        !term ||
        variant.itemName.toLowerCase().includes(term) ||
        variant.variantName.toLowerCase().includes(term) ||
        (variant.sku ?? "").toLowerCase().includes(term)
      );
    });
  }, [variants, search]);

  const hasAvailableProducts = variants.some(
    (variant) => variant.canSetOpeningStock,
  );

  const numericQuantity = Number(quantity);
  const quantityIsValid = quantity.trim() !== "" && numericQuantity > 0;

  const baseEquivalent =
    selectedUnit && !selectedUnit.isBase && quantityIsValid
      ? numericQuantity * Number(selectedUnit.conversionFactor)
      : null;

  const canSubmit =
    !isSubmitting && !!variantId && !!unitId && quantityIsValid;

  function handleVariantChange(id: string) {
    setVariantId(id);

    const variant = variants.find((item) => item.id === id);
    const base = variant?.units.find((unit) => unit.isBase);

    setUnitId(base?.id ?? "");
    setQuantity("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!variantId || !unitId || !quantity.trim()) return;

    const result = await createOpeningStock({
      variantId,
      unitId,
      quantity: quantity.trim(),
      notes: notes.trim() || undefined,
    });

    if (result.success) {
      setVariantId("");
      setUnitId("");
      setQuantity("");
      setNotes("");
      setSearch("");
    }
  }

  if (isLoading) {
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
          Opening stock
        </h1>
        <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
          Record the physical quantity you already have on hand for a product
          before you start tracking sales and purchases.
        </p>
      </header>

      {error && <Banner tone="error">{error}</Banner>}
      {successMessage && <Banner tone="success">{successMessage}</Banner>}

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
                  {hasAvailableProducts
                    ? "No products match your search."
                    : "No products are available for opening stock at this location."}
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
                        selected
                          ? "bg-emerald-500/10"
                          : "hover:bg-muted/50"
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
            title="Enter the quantity"
            hint="Count what is physically on the shelf."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="unit" className="text-sm font-medium">
                  Unit
                </label>
                <select
                  id="unit"
                  value={unitId}
                  onChange={(event) => setUnitId(event.target.value)}
                  required
                  disabled={!selectedVariant}
                  className={inputClass}
                >
                  <option value="">
                    {selectedVariant ? "Select unit" : "Choose a product first"}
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
                <label htmlFor="quantity" className="text-sm font-medium">
                  Quantity
                </label>
                <div className="relative">
                  <input
                    id="quantity"
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={quantity}
                    onChange={(event) => setQuantity(event.target.value)}
                    placeholder="0"
                    required
                    disabled={!selectedUnit}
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

            {selectedUnit && (
              <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
                <Icon className="mt-px size-3.5 shrink-0">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 11v5M12 7.5v.01" />
                </Icon>
                {selectedUnit.isBase
                  ? `Counting in ${selectedUnit.name} (${selectedUnit.symbol}), the base unit.`
                  : `1 ${selectedUnit.symbol} = ${selectedUnit.conversionFactor} base units.`}
              </p>
            )}
          </Step>

          {/* 3. NOTES */}
          <section className="flex gap-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white">
              3
            </span>

            <div className="min-w-0 flex-1">
              <label htmlFor="notes" className="block font-semibold leading-8">
                Add a note{" "}
                <span className="text-sm font-normal text-muted-foreground">
                  (optional)
                </span>
              </label>
              <textarea
                id="notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={3}
                maxLength={1000}
                placeholder="e.g. Counted on 1 Dec before opening"
                className={`${inputClass} mt-2 resize-none`}
              />
              <p className="mt-1 text-right text-xs tabular-nums text-muted-foreground">
                {notes.length}/1000
              </p>
            </div>
          </section>

          <div className="mt-6 flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              Opening stock is added to your inventory as the starting balance.
            </p>

            <button
              type="submit"
              disabled={!canSubmit}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? (
                "Saving..."
              ) : (
                <>
                  <Icon>
                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                  </Icon>
                  Record opening stock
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
                  Recording stock at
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
          </div>
        </aside>
      </div>
    </div>
  );
}