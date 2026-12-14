"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useParams } from "next/navigation";
import {
  useStockAdjustmentDetail,
  useStockAdjustmentOptions,
} from "@/hooks/use-stock-adjustments";

type ConfirmState =
  | { kind: "remove"; itemId: string; name: string }
  | { kind: "post" }
  | { kind: "cancel" }
  | null;

function isValidQuantityDelta(value: string) {
  if (!/^-?\d{1,14}(\.\d{1,4})?$/.test(value.trim())) {
    return false;
  }

  const quantity = Number(value);

  return Number.isFinite(quantity) && quantity !== 0;
}

function formatDate(value: string | null | undefined) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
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

function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "DRAFT"
      ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"
      : status === "POSTED"
        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
        : "bg-muted text-muted-foreground";

  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-sm font-medium capitalize ${tone}`}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {status.toLowerCase()}
    </span>
  );
}

function Modal({
  title,
  description,
  onClose,
  children,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl border bg-background shadow-xl sm:rounded-2xl"
      >
        <div className="px-5 pb-1 pt-5 sm:px-6">
          <h2 className="text-lg font-semibold">{title}</h2>
          {description && (
            <p className="mt-1.5 text-sm text-muted-foreground">
              {description}
            </p>
          )}
        </div>

        {children}
      </div>
    </div>
  );
}

const inputClass =
  "w-full rounded-md border bg-background px-3 py-2 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/25 disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-destructive/20";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:cursor-not-allowed disabled:opacity-50";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const dangerButton =
  "inline-flex items-center justify-center gap-2 rounded-md bg-destructive px-4 py-2 text-sm font-medium text-white hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function StockAdjustmentDetailPage() {
  const params = useParams<{ adjustmentId: string }>();
  const adjustmentId = params.adjustmentId;

  const {
    adjustment,
    items,
    loading,
    submitting,
    error,
    successMessage,
    addItem,
    updateItem,
    removeItem,
    postAdjustment,
    cancelAdjustment,
  } = useStockAdjustmentDetail(adjustmentId);

  const {
    variants,
    loading: optionsLoading,
    error: optionsError,
  } = useStockAdjustmentOptions();

  const [variantId, setVariantId] = useState("");
  const [quantityDelta, setQuantityDelta] = useState("");
  const [itemNotes, setItemNotes] = useState("");

  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editQuantity, setEditQuantity] = useState("");
  const [editNotes, setEditNotes] = useState("");

  const [confirm, setConfirm] = useState<ConfirmState>(null);

  const isDraft = adjustment?.status === "DRAFT";

  const availableVariants = useMemo(() => {
    const existingVariantIds = new Set(items.map((item) => item.variant_id));

    return variants.filter(
      (variant) => variant.canAdjust && !existingVariantIds.has(variant.id),
    );
  }, [variants, items]);

  const selectedVariant = variants.find((variant) => variant.id === variantId);

  const increases = items.filter((item) => Number(item.quantity_delta) > 0);
  const decreases = items.filter((item) => Number(item.quantity_delta) < 0);

  const deltaIsValid = isValidQuantityDelta(quantityDelta);
  const deltaHasError = quantityDelta.trim() !== "" && !deltaIsValid;
  const deltaNumber = Number(quantityDelta);

  function startEditing(item: (typeof items)[number]) {
    setEditingItemId(item.id);
    setEditQuantity(String(item.quantity_delta));
    setEditNotes(item.notes ?? "");
  }

  function cancelEditing() {
    setEditingItemId(null);
    setEditQuantity("");
    setEditNotes("");
  }

  async function handleAddItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!variantId || !quantityDelta.trim()) return;

    const result = await addItem({
      variantId,
      quantityDelta: quantityDelta.trim(),
      notes: itemNotes.trim() || null,
    });

    if (result.success) {
      setVariantId("");
      setQuantityDelta("");
      setItemNotes("");
    }
  }

  async function handleUpdateItem(
    event: FormEvent<HTMLFormElement>,
    itemId: string,
  ) {
    event.preventDefault();

    if (!editQuantity.trim()) return;

    const result = await updateItem(itemId, {
      quantityDelta: editQuantity.trim(),
      notes: editNotes.trim() || null,
    });

    if (result.success) {
      cancelEditing();
    }
  }

  async function runConfirmedAction() {
    if (!confirm) return;

    try {
      if (confirm.kind === "remove") {
        await removeItem(confirm.itemId);
      } else if (confirm.kind === "post") {
        await postAdjustment();
      } else {
        await cancelAdjustment();
      }
    } finally {
      setConfirm(null);
    }
  }

  /* ----------------------------- loading / empty ---------------------------- */

  if (loading) {
    return (
      <div
        className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-8"
        aria-busy="true"
      >
        <div className="h-5 w-40 animate-pulse rounded bg-muted" />
        <div className="h-9 w-64 animate-pulse rounded-md bg-muted" />
        <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
          <div className="h-80 animate-pulse rounded-xl border bg-muted/40" />
          <div className="h-64 animate-pulse rounded-xl border bg-muted/40" />
        </div>
      </div>
    );
  }

  if (!adjustment) {
    return (
      <div className="mx-auto w-full max-w-6xl p-4 md:p-8">
        <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <Icon className="size-6">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v5M12 16.5v.01" />
            </Icon>
          </div>
          <p className="mt-4 font-medium">Adjustment not found</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {error || "It may have been removed, or the link is incorrect."}
          </p>
          <Link
            href="/manage-inventory/adjustments"
            className={`${primaryButton} mt-5`}
          >
            Back to stock adjustments
          </Link>
        </div>
      </div>
    );
  }

  /* --------------------------------- content -------------------------------- */

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-8">
      {/* HEADER */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/manage-inventory/adjustments"
            className="inline-flex items-center gap-1 rounded text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Icon className="size-3.5">
              <path d="m15 6-6 6 6 6" />
            </Icon>
            Stock adjustments
          </Link>

          <h1 className="mt-2 font-mono text-2xl font-semibold tracking-tight md:text-3xl">
            {adjustment.adjustment_number}
          </h1>

          <p className="mt-1.5 text-sm text-muted-foreground">
            {isDraft
              ? "Add the items to correct, then post the adjustment to update stock."
              : "Items and stock changes recorded for this adjustment."}
          </p>
        </div>

        <StatusBadge status={adjustment.status} />
      </header>

      {error && <Banner tone="error">{error}</Banner>}
      {successMessage && <Banner tone="success">{successMessage}</Banner>}

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        {/* MAIN COLUMN */}
        <div className="min-w-0 space-y-6">
          {/* ITEMS */}
          <section className="overflow-hidden rounded-xl border bg-card">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <h2 className="font-semibold">Adjustment items</h2>
              <span className="text-sm text-muted-foreground">
                {items.length} item{items.length === 1 ? "" : "s"}
              </span>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-14 text-center">
                <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Icon className="size-6">
                    <path d="M21 8 12 3 3 8l9 5 9-5Z" />
                    <path d="M3 8v8l9 5 9-5V8" />
                  </Icon>
                </div>
                <p className="mt-4 font-medium">No items yet</p>
                <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                  {isDraft
                    ? "Add a product below to start building this adjustment."
                    : "No items were added to this adjustment."}
                </p>
              </div>
            ) : (
              <ul className="divide-y">
                {items.map((item) => {
                  const variant = item.variant;
                  const baseUnit = variants.find(
                    (entry) => entry.id === item.variant_id,
                  )?.baseUnit;
                  const increase = Number(item.quantity_delta) > 0;
                  const productName = `${variant?.itemName || "Unknown product"} — ${
                    variant?.variant_name || "Unknown variant"
                  }`;

                  return (
                    <li key={item.id} className="p-4 sm:px-5">
                      {editingItemId === item.id ? (
                        <form
                          onSubmit={(event) => handleUpdateItem(event, item.id)}
                          className="space-y-4 rounded-lg bg-muted/30 p-4"
                        >
                          <p className="font-medium">{productName}</p>

                          <div className="space-y-1.5">
                            <label
                              htmlFor={`edit-quantity-${item.id}`}
                              className="text-sm font-medium"
                            >
                              Quantity change
                            </label>

                            <div className="relative">
                              <input
                                id={`edit-quantity-${item.id}`}
                                type="number"
                                step="any"
                                value={editQuantity}
                                onChange={(event) =>
                                  setEditQuantity(event.target.value)
                                }
                                required
                                autoFocus
                                aria-invalid={
                                  editQuantity.trim() !== "" &&
                                  !isValidQuantityDelta(editQuantity)
                                }
                                className={`${inputClass} ${baseUnit ? "pr-14" : ""}`}
                              />
                              {baseUnit && (
                                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                                  {baseUnit.symbol}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <label
                              htmlFor={`edit-notes-${item.id}`}
                              className="text-sm font-medium"
                            >
                              Notes
                            </label>

                            <textarea
                              id={`edit-notes-${item.id}`}
                              value={editNotes}
                              onChange={(event) =>
                                setEditNotes(event.target.value)
                              }
                              rows={2}
                              maxLength={1000}
                              className={`${inputClass} resize-none`}
                            />
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="submit"
                              disabled={
                                submitting || !isValidQuantityDelta(editQuantity)
                              }
                              className={primaryButton}
                            >
                              {submitting ? "Saving..." : "Save changes"}
                            </button>

                            <button
                              type="button"
                              onClick={cancelEditing}
                              disabled={submitting}
                              className={secondaryButton}
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                          <div className="flex min-w-0 flex-1 items-start gap-3">
                            <span
                              className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${
                                increase
                                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                  : "bg-destructive/10 text-destructive"
                              }`}
                            >
                              <Icon className="size-5">
                                {increase ? (
                                  <>
                                    <path d="M12 19V5" />
                                    <path d="m6 11 6-6 6 6" />
                                  </>
                                ) : (
                                  <>
                                    <path d="M12 5v14" />
                                    <path d="m6 13 6 6 6-6" />
                                  </>
                                )}
                              </Icon>
                            </span>

                            <div className="min-w-0">
                              <p className="font-medium">{productName}</p>

                              {variant?.sku && (
                                <span className="mt-1 inline-block rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                                  {variant.sku}
                                </span>
                              )}

                              {item.notes && (
                                <p className="mt-1.5 text-sm text-muted-foreground">
                                  {item.notes}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 sm:justify-end">
                            <span
                              className={`rounded-md px-2.5 py-1 text-sm font-semibold tabular-nums ${
                                increase
                                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                  : "bg-destructive/10 text-destructive"
                              }`}
                            >
                              {increase ? "+" : ""}
                              {item.quantity_delta} {baseUnit?.symbol || ""}
                            </span>

                            {isDraft && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => startEditing(item)}
                                  disabled={submitting}
                                  aria-label={`Edit ${productName}`}
                                  className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-50"
                                >
                                  <Icon>
                                    <path d="M4 20h4L19 9l-4-4L4 16v4Z" />
                                    <path d="m13.5 6.5 4 4" />
                                  </Icon>
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirm({
                                      kind: "remove",
                                      itemId: item.id,
                                      name: productName,
                                    })
                                  }
                                  disabled={submitting}
                                  aria-label={`Remove ${productName}`}
                                  className="rounded-md p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive disabled:opacity-50"
                                >
                                  <Icon>
                                    <path d="M4 7h16" />
                                    <path d="M10 11v6M14 11v6" />
                                    <path d="M6 7l1 13h10l1-13" />
                                    <path d="M9 7V4h6v3" />
                                  </Icon>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* ADD ITEM */}
          {isDraft && (
            <section className="rounded-xl border bg-card p-5 md:p-6">
              <h2 className="font-semibold">Add item</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Enter a positive number to increase stock or a negative number
                to decrease it. Quantities use the product&apos;s base unit.
              </p>

              {optionsLoading ? (
                <div className="mt-5 h-24 animate-pulse rounded-lg bg-muted/40" />
              ) : optionsError ? (
                <div className="mt-5">
                  <Banner tone="error">{optionsError}</Banner>
                </div>
              ) : availableVariants.length === 0 ? (
                <div className="mt-5 rounded-lg border border-dashed px-4 py-8 text-center">
                  <p className="text-sm font-medium">
                    Every adjustable product is already added
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Edit an existing item above if you need to change it.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleAddItem} className="mt-5 space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="adjustment-variant"
                      className="text-sm font-medium"
                    >
                      Product / variant
                    </label>

                    <select
                      id="adjustment-variant"
                      value={variantId}
                      onChange={(event) => setVariantId(event.target.value)}
                      required
                      className={inputClass}
                    >
                      <option value="">Select product</option>

                      {availableVariants.map((variant) => (
                        <option key={variant.id} value={variant.id}>
                          {variant.itemName} — {variant.variantName}
                          {variant.sku ? ` (${variant.sku})` : ""}
                        </option>
                      ))}
                    </select>

                    {selectedVariant && (
                      <p className="text-xs text-muted-foreground">
                        Base unit:{" "}
                        {selectedVariant.baseUnit
                          ? `${selectedVariant.baseUnit.name} (${selectedVariant.baseUnit.symbol})`
                          : "Unavailable"}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="adjustment-quantity"
                      className="text-sm font-medium"
                    >
                      Quantity change
                    </label>

                    <div className="relative">
                      <input
                        id="adjustment-quantity"
                        type="number"
                        step="any"
                        value={quantityDelta}
                        onChange={(event) => setQuantityDelta(event.target.value)}
                        required
                        placeholder="e.g. 5 or -2"
                        aria-invalid={deltaHasError}
                        className={`${inputClass} ${selectedVariant?.baseUnit ? "pr-14" : ""}`}
                      />
                      {selectedVariant?.baseUnit && (
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                          {selectedVariant.baseUnit.symbol}
                        </span>
                      )}
                    </div>

                    <p
                      className={`text-xs ${
                        deltaHasError
                          ? "text-destructive"
                          : deltaIsValid
                            ? deltaNumber > 0
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-destructive"
                            : "text-muted-foreground"
                      }`}
                    >
                      {deltaHasError
                        ? "Enter a number other than 0, with up to 14 digits and 4 decimal places."
                        : deltaIsValid
                          ? deltaNumber > 0
                            ? `This will increase stock by ${deltaNumber}.`
                            : `This will decrease stock by ${Math.abs(deltaNumber)}.`
                          : "Positive increases stock. Negative decreases stock."}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="adjustment-item-notes"
                      className="text-sm font-medium"
                    >
                      Item notes{" "}
                      <span className="font-normal text-muted-foreground">
                        (optional)
                      </span>
                    </label>

                    <textarea
                      id="adjustment-item-notes"
                      value={itemNotes}
                      onChange={(event) => setItemNotes(event.target.value)}
                      rows={2}
                      maxLength={1000}
                      placeholder="e.g. Found 3 extra boxes during the count"
                      className={`${inputClass} resize-none`}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !variantId || !deltaIsValid}
                    className={primaryButton}
                  >
                    <Icon>
                      <path d="M12 5v14M5 12h14" />
                    </Icon>
                    {submitting ? "Adding..." : "Add item"}
                  </button>
                </form>
              )}
            </section>
          )}
        </div>

        {/* SIDE COLUMN */}
        <aside className="space-y-4 lg:sticky lg:top-6">
          {/* DETAILS */}
          <div className="rounded-xl border bg-card p-5">
            <h2 className="text-sm font-semibold">Details</h2>

            <dl className="mt-4 space-y-4 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Reason</dt>
                <dd className="mt-0.5 font-medium">{adjustment.reason}</dd>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <dt className="text-xs text-muted-foreground">Created</dt>
                  <dd className="mt-0.5">{formatDate(adjustment.created_at)}</dd>
                </div>

                {adjustment.posted_at && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Posted</dt>
                    <dd className="mt-0.5">
                      {formatDate(adjustment.posted_at)}
                    </dd>
                  </div>
                )}
              </div>

              {adjustment.notes && (
                <div>
                  <dt className="text-xs text-muted-foreground">Notes</dt>
                  <dd className="mt-0.5 whitespace-pre-wrap text-muted-foreground">
                    {adjustment.notes}
                  </dd>
                </div>
              )}
            </dl>

            <div className="mt-5 grid grid-cols-3 gap-2 border-t pt-4 text-center">
              <div>
                <p className="text-xl font-semibold tabular-nums">
                  {items.length}
                </p>
                <p className="text-xs text-muted-foreground">Items</p>
              </div>
              <div>
                <p className="text-xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {increases.length}
                </p>
                <p className="text-xs text-muted-foreground">Increases</p>
              </div>
              <div>
                <p className="text-xl font-semibold tabular-nums text-destructive">
                  {decreases.length}
                </p>
                <p className="text-xs text-muted-foreground">Decreases</p>
              </div>
            </div>
          </div>

          {/* ACTIONS */}
          {isDraft && (
            <div className="rounded-xl border bg-card p-5">
              <h2 className="text-sm font-semibold">Finish this adjustment</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Posting applies the stock changes. A posted adjustment cannot be
                edited or cancelled.
              </p>

              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setConfirm({ kind: "post" })}
                  disabled={submitting || items.length === 0}
                  className={primaryButton}
                >
                  <Icon>
                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                  </Icon>
                  {submitting ? "Processing..." : "Post adjustment"}
                </button>

                {items.length === 0 && (
                  <p className="text-center text-xs text-muted-foreground">
                    Add at least one item to post.
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => setConfirm({ kind: "cancel" })}
                  disabled={submitting}
                  className="inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel adjustment
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* CONFIRM DIALOG */}
      {confirm && (
        <Modal
          title={
            confirm.kind === "remove"
              ? "Remove this item?"
              : confirm.kind === "post"
                ? "Post this adjustment?"
                : "Cancel this draft?"
          }
          description={
            confirm.kind === "remove"
              ? `"${confirm.name}" will be removed from the adjustment.`
              : confirm.kind === "post"
                ? "Stock balances will be updated and this action cannot be undone."
                : "This draft adjustment will be cancelled. This action cannot be undone."
          }
          onClose={() => !submitting && setConfirm(null)}
        >
          <div className="flex flex-col-reverse gap-2 p-5 sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              onClick={() => setConfirm(null)}
              disabled={submitting}
              className={secondaryButton}
            >
              {confirm.kind === "cancel" ? "Keep draft" : "Cancel"}
            </button>

            <button
              type="button"
              onClick={() => void runConfirmedAction()}
              disabled={submitting}
              className={confirm.kind === "post" ? primaryButton : dangerButton}
            >
              {submitting
                ? "Working..."
                : confirm.kind === "remove"
                  ? "Remove item"
                  : confirm.kind === "post"
                    ? "Post adjustment"
                    : "Cancel adjustment"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}