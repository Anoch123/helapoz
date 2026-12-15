
"use client";

import { useMemo, useState } from "react";
import type { FormEvent } from "react";

import { Banner, IconSVG } from "@/components/widgets/layouts/page-kit";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Can } from "@/components/widgets/auth/access-control";

import { isValidQuantityDelta } from "@/lib/utils/helper-functions";
import {
  AdjustmentHook,
  AdjustmentItem,
  Direction,
  OptionsHook,
  Variant,
} from "@/lib/types/helper.type";

import QuantityField, {
  toSigned,
} from "./components/quantity-field";
import VariantPicker from "./components/variant-picker";

const INVENTORY_ADJUSTMENT_PERMISSIONS = {
  ADD: "inventory.adjustments.manage",
} as const;

type Props = {
  items: AdjustmentHook["items"];
  variants: OptionsHook["variants"];
  isDraft: boolean;
  submitting: boolean;
  optionsLoading: boolean;
  optionsError: string | null;
  onAddItem: (input: {
    variantId: string;
    quantityDelta: string;
    notes: string | null;
  }) => Promise<{ success: boolean }>;
  onUpdateItem: (
    itemId: string,
    input: {
      quantityDelta: string;
      notes: string | null;
    },
  ) => Promise<{ success: boolean }>;
  onRemoveItem: (itemId: string, name: string) => void;
};

const UP_TONE =
  "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";

const DOWN_TONE = "bg-destructive/10 text-destructive";

export default function AdjustmentItemsSection({
  items: itemsProp,
  variants: variantsProp,
  isDraft,
  submitting,
  optionsLoading,
  optionsError,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
}: Props) {
  const items = useMemo(() => itemsProp ?? [], [itemsProp]);
  const variants = useMemo(() => variantsProp ?? [], [variantsProp]);

  // Add item state
  const [variantId, setVariantId] = useState("");
  const [direction, setDirection] = useState<Direction>("increase");
  const [magnitude, setMagnitude] = useState("");
  const [itemNotes, setItemNotes] = useState("");

  // Edit item state
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editDirection, setEditDirection] =
    useState<Direction>("increase");
  const [editMagnitude, setEditMagnitude] = useState("");
  const [editNotes, setEditNotes] = useState("");

  const availableVariants = useMemo(() => {
    const existingVariantIds = new Set(
      items.map((item) => item.variant_id),
    );

    return variants.filter(
      (variant) =>
        variant.canAdjust && !existingVariantIds.has(variant.id),
    );
  }, [variants, items]);

  const selectedVariant = variants.find(
    (variant) => variant.id === variantId,
  );

  const quantityDelta = toSigned(direction, magnitude);
  const deltaIsValid = isValidQuantityDelta(quantityDelta);
  const deltaHasError =
    magnitude.trim() !== "" && !deltaIsValid;

  const editDelta = toSigned(editDirection, editMagnitude);
  const editIsValid = isValidQuantityDelta(editDelta);
  const editHasError =
    editMagnitude.trim() !== "" && !editIsValid;

  const increases = items.filter(
    (item) => Number(item.quantity_delta) > 0,
  );

  const decreases = items.length - increases.length;

  function getProductName(item: AdjustmentItem) {
    return `${
      item.variant?.itemName || "Unknown product"
    } — ${item.variant?.variant_name || "Unknown variant"}`;
  }

  function startEditing(item: AdjustmentItem) {
    const value = String(item.quantity_delta);

    setEditingItemId(item.id);
    setEditDirection(
      Number(value) < 0 ? "decrease" : "increase",
    );
    setEditMagnitude(value.replace(/^-/, ""));
    setEditNotes(item.notes ?? "");
  }

  function cancelEditing() {
    setEditingItemId(null);
    setEditMagnitude("");
    setEditNotes("");
  }

  async function handleAddItem(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!variantId || !deltaIsValid || submitting) return;

    const result = await onAddItem({
      variantId,
      quantityDelta,
      notes: itemNotes.trim() || null,
    });

    if (result.success) {
      setVariantId("");
      setDirection("increase");
      setMagnitude("");
      setItemNotes("");
    }
  }

  async function handleUpdateItem(
    event: FormEvent<HTMLFormElement>,
    itemId: string,
  ) {
    event.preventDefault();

    if (!editIsValid || submitting) return;

    const result = await onUpdateItem(itemId, {
      quantityDelta: editDelta,
      notes: editNotes.trim() || null,
    });

    if (result.success) {
      cancelEditing();
    }
  }

  const previewNumber = Math.abs(Number(quantityDelta));

  return (
    <div className="space-y-6">
      {/* Adjustment items */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold tracking-tight">
            Items
          </h2>

          {items.length > 0 && (
            <div className="flex items-center gap-2 text-xs font-medium">
              <span className={`rounded-full px-2.5 py-1 ${UP_TONE}`}>
                {increases.length} increase
                {increases.length === 1 ? "" : "s"}
              </span>

              <span className={`rounded-full px-2.5 py-1 ${DOWN_TONE}`}>
                {decreases} decrease
                {decreases === 1 ? "" : "s"}
              </span>
            </div>
          )}
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed px-6 py-14 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <IconSVG className="size-7">
                <path d="M21 8 12 3 3 8l9 5 9-5Z" />
                <path d="M3 8v8l9 5 9-5V8" />
              </IconSVG>
            </div>

            <p className="mt-4 font-medium">No items yet</p>

            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {isDraft
                ? "Add a product below to start building this adjustment."
                : "No items were added to this adjustment."}
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {items.map((item) => {
              const baseUnit = variants.find(
                (variant) => variant.id === item.variant_id,
              )?.baseUnit;

              const increase =
                Number(item.quantity_delta) > 0;

              const productName = getProductName(item);

              if (editingItemId === item.id) {
                return (
                  <li key={item.id}>
                    <form
                      onSubmit={(event) =>
                        handleUpdateItem(event, item.id)
                      }
                      className="space-y-4 rounded-xl border border-emerald-600/50 bg-card p-4 shadow-sm"
                    >
                      <p className="font-medium">
                        {productName}
                      </p>

                      <div className="space-y-2">
                        <Label htmlFor={`edit-quantity-${item.id}`}>
                          Quantity change
                        </Label>

                        <QuantityField
                          id={`edit-quantity-${item.id}`}
                          direction={editDirection}
                          magnitude={editMagnitude}
                          unit={baseUnit?.symbol}
                          disabled={submitting}
                          autoFocus
                          invalid={editHasError}
                          onDirectionChange={setEditDirection}
                          onMagnitudeChange={setEditMagnitude}
                        />

                        {editHasError && (
                          <p className="text-xs text-destructive">
                            Enter a number above 0, with up to 14
                            digits and 4 decimal places.
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`edit-notes-${item.id}`}>
                          Notes
                        </Label>

                        <Textarea
                          id={`edit-notes-${item.id}`}
                          value={editNotes}
                          onChange={(event) =>
                            setEditNotes(event.target.value)
                          }
                          rows={2}
                          maxLength={1000}
                          disabled={submitting}
                          className="resize-none"
                        />
                      </div>

                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={cancelEditing}
                          disabled={submitting}
                        >
                          Cancel
                        </Button>

                        <Button
                          type="submit"
                          disabled={submitting || !editIsValid}
                          className="bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                          {submitting
                            ? "Saving..."
                            : "Save changes"}
                        </Button>
                      </div>
                    </form>
                  </li>
                );
              }

              return (
                <li
                  key={item.id}
                  className="group flex items-center gap-3 rounded-xl border bg-card p-3 transition hover:shadow-md sm:gap-4"
                >
                  <div
                    className={`flex h-14 min-w-20 shrink-0 flex-col items-center justify-center rounded-lg px-2 ${
                      increase ? UP_TONE : DOWN_TONE
                    }`}
                  >
                    <span className="text-lg font-semibold leading-none tabular-nums">
                      {increase ? "+" : ""}
                      {item.quantity_delta}
                    </span>

                    {baseUnit?.symbol && (
                      <span className="mt-1 text-[11px] font-medium uppercase opacity-80">
                        {baseUnit.symbol}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {productName}
                    </p>

                    <div className="mt-1 flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                      {item.variant?.sku && (
                        <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono">
                          {item.variant.sku}
                        </span>
                      )}

                      {item.notes && (
                        <span className="truncate">
                          {item.notes}
                        </span>
                      )}
                    </div>
                  </div>

                  {isDraft && (
                    <div className="flex shrink-0 items-center gap-1 sm:opacity-0 sm:transition sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => startEditing(item)}
                        disabled={submitting}
                        aria-label={`Edit ${productName}`}
                        className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
                      >
                        <IconSVG>
                          <path d="M4 20h4L19 9l-4-4L4 16v4Z" />
                          <path d="m13.5 6.5 4 4" />
                        </IconSVG>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onRemoveItem(item.id, productName)
                        }
                        disabled={submitting}
                        aria-label={`Remove ${productName}`}
                        className="rounded-full p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                      >
                        <IconSVG>
                          <path d="M4 7h16" />
                          <path d="M10 11v6M14 11v6" />
                          <path d="M6 7l1 13h10l1-13" />
                          <path d="M9 7V4h6v3" />
                        </IconSVG>
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Add item */}
      {isDraft && (
        <section className="relative rounded-2xl border bg-card p-5 md:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
          >
            <div className="absolute -right-16 -top-20 size-48 rounded-full bg-emerald-500/10 blur-3xl" />
          </div>

          <div className="relative">
            <h2 className="text-lg font-semibold tracking-tight">
              Add item
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Pick a product, choose add or remove, then enter how
              many. Uses the product&apos;s base unit.
            </p>

            {optionsLoading ? (
              <div className="mt-5 h-40 animate-pulse rounded-xl bg-muted/40" />
            ) : optionsError ? (
              <div className="mt-5">
                <Banner tone="error">
                  {optionsError}
                </Banner>
              </div>
            ) : availableVariants.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed px-4 py-8 text-center">
                <p className="text-sm font-medium">
                  Every adjustable product is already added
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  Edit an existing item above if you need to change it.
                </p>
              </div>
            ) : (
              <form
                onSubmit={handleAddItem}
                className="mt-5 space-y-5"
              >
                <div className="space-y-2">
                  <Label htmlFor="adjustment-variant">
                    Product / variant
                  </Label>

                  <VariantPicker
                    variants={availableVariants}
                    value={variantId}
                    disabled={submitting}
                    onChange={(id) => {
                      setVariantId(id);
                      setMagnitude("");
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="adjustment-quantity">
                    Quantity change
                  </Label>

                  <QuantityField
                    id="adjustment-quantity"
                    direction={direction}
                    magnitude={magnitude}
                    unit={selectedVariant?.baseUnit?.symbol}
                    disabled={submitting}
                    invalid={deltaHasError}
                    onDirectionChange={setDirection}
                    onMagnitudeChange={setMagnitude}
                  />

                  <p
                    className={`text-xs ${
                      deltaHasError
                        ? "text-destructive"
                        : deltaIsValid
                          ? direction === "increase"
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-destructive"
                          : "text-muted-foreground"
                    }`}
                  >
                    {deltaHasError
                      ? "Enter a number above 0, with up to 14 digits and 4 decimal places."
                      : deltaIsValid
                        ? direction === "increase"
                          ? `This will increase stock by ${previewNumber}.`
                          : `This will decrease stock by ${previewNumber}.`
                        : "Enter how many units to add or remove."}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="adjustment-item-notes">
                    Item notes{" "}
                    <span className="font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </Label>

                  <Textarea
                    id="adjustment-item-notes"
                    value={itemNotes}
                    onChange={(event) =>
                      setItemNotes(event.target.value)
                    }
                    rows={2}
                    maxLength={1000}
                    disabled={submitting}
                    placeholder="e.g. Found 3 extra boxes during the count"
                    className="resize-none"
                  />
                </div>

                <Can permissions={INVENTORY_ADJUSTMENT_PERMISSIONS.ADD}>
                  <Button
                    type="submit"
                    disabled={
                      submitting || !variantId || !deltaIsValid
                    }
                    className="h-11 w-full gap-2 bg-emerald-600 text-white hover:bg-emerald-700 sm:w-auto sm:px-6"
                  >
                    <IconSVG>
                      <path d="M12 5v14M5 12h14" />
                    </IconSVG>

                    {submitting ? "Adding..." : "Add item"}
                  </Button>
                </Can>
              </form>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
