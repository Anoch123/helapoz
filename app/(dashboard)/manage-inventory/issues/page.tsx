"use client";

import { useMemo, useState } from "react";

import { useStockIssue } from "@/hooks/use-stock-issue";

import VariantPicker from "@/components/widgets/inventory-management/stock-adjustment/components/variant-picker";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { PageSkeleton } from "@/components/widgets/layouts/page-skeleton";

import {
  IconSVG,
  PageContainer,
  PageHeader,
  Step,
} from "@/components/widgets/layouts/page-kit";

import { SlidersHorizontal } from "lucide-react";

import {
  formatNumber,
  isValidQuantityDelta,
} from "@/lib/utils/helper-functions";
import StockIssueConfirmDialog from "@/components/models/stock-issue-confirm-dialog";
import { Can } from "@/components/widgets/auth/access-control";

const INVENTORY_ISSUES_PERMISSIONS = {
  VIEW: "inventory.issue.view",
  ISSUE_STOCK: "inventory.issue.manage",
} as const;

const ISSUE_REASONS = [
  {
    value: "DAMAGE",
    label: "Damaged stock",
    hint: "Broken, spoiled or unsellable",
    icon: (
      <>
        <path d="M12 3 2.5 20h19L12 3Z" />
        <path d="M12 10v4M12 17v.01" />
      </>
    ),
  },
  {
    value: "INTERNAL_USE",
    label: "Internal use",
    hint: "Used by your own business",
    icon: (
      <>
        <path d="M3 21V8l9-5 9 5v13" />
        <path d="M9 21v-6h6v6" />
      </>
    ),
  },
  {
    value: "LOSS",
    label: "Stock loss",
    hint: "Missing or stolen",
    icon: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5M8.5 11h5" />
      </>
    ),
  },
  {
    value: "SAMPLE",
    label: "Sample",
    hint: "Given away for promotion",
    icon: (
      <>
        <path d="M20 12v9H4v-9" />
        <path d="M2 7h20v5H2zM12 21V7" />
        <path d="M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0" />
      </>
    ),
  },
  {
    value: "OTHER",
    label: "Other",
    hint: "Anything else",
    icon: (
      <>
        <circle cx="6" cy="12" r="1.2" />
        <circle cx="12" cy="12" r="1.2" />
        <circle cx="18" cy="12" r="1.2" />
      </>
    ),
  },
];

export default function StockIssuesPage() {
  const {
    location,
    variants,
    loading,
    submitting,
    error,
    successMessage,
    confirmOpen,
    setConfirmOpen,
    handleSubmit: submitIssueForm,
    handleConfirm,
  } = useStockIssue();

  const [variantId, setVariantId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [referenceType, setReferenceType] = useState("DAMAGE");
  const [referenceId, setReferenceId] = useState("");
  const [notes, setNotes] = useState("");

  const availableVariants = useMemo(
    () =>
      variants
        .filter((variant) => variant.canIssue)
        .map((variant) => ({
          ...variant,
          baseUnit: variant.units.find((unit) => unit.isBase) ?? null,
        })),
    [variants],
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

  const selectedReason = ISSUE_REASONS.find(
    (reason) => reason.value === referenceType,
  );

  const quantityIsValid = isValidQuantityDelta(quantity);
  const quantityHasError = quantity.trim() !== "" && !quantityIsValid;

  const baseEquivalent =
    selectedUnit && !selectedUnit.isBase && quantityIsValid
      ? Number(quantity) * Number(selectedUnit.conversionFactor)
      : null;

  const canSubmit =
    !submitting &&
    !!variantId &&
    !!unitId &&
    quantityIsValid &&
    !!referenceType;

  function handleVariantChange(value: string) {
    setVariantId(value);

    const nextVariant = variants.find((variant) => variant.id === value);

    setUnitId(nextVariant?.units[0]?.id ?? "");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    submitIssueForm(event, canSubmit);
  }

  async function handleConfirmIssue() {
    const result = await handleConfirm({
      variantId,
      unitId,
      quantity: quantity.trim(),
      referenceType,
      referenceId: referenceId.trim() || null,
      notes: notes.trim() || null,
    });

    if (result.success) {
      setQuantity("");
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
        title="Stock issues"
        description="Record stock that leaves your active inventory location without a sale, such as damage, loss or samples."
      />

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="mb-5 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          {successMessage}
        </div>
      )}

      {availableVariants.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <IconSVG className="size-6">
              <path d="M21 8 12 3 3 8l9 5 9-5Z" />
              <path d="M3 8v8l9 5 9-5V8" />
              <path d="M12 13v8" />
            </IconSVG>
          </div>

          <p className="mt-4 font-medium">No products to issue yet</p>

          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Only products with sellable units can be issued. Add a sellable unit
            to a product and it will appear here.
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
              hint="Open the list and search by name, variant or SKU."
            >
              <Can permissions={INVENTORY_ISSUES_PERMISSIONS.ISSUE_STOCK}>
                <VariantPicker
                  variants={availableVariants}
                  value={variantId}
                  disabled={submitting}
                  onChange={handleVariantChange}
                />
              </Can>
            </Step>

            {/* 2. UNIT + QUANTITY */}
            <Step
              number={2}
              title="Enter the quantity leaving"
              hint="Choose the unit you are counting in."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="issue-unit">Issue unit</Label>

                  <Select
                    value={unitId}
                    onValueChange={(value) => setUnitId(value ?? "")}
                    disabled={!selectedVariant || submitting}
                  >
                    <SelectTrigger id="issue-unit">
                      <SelectValue
                        placeholder={
                          selectedVariant
                            ? "Select unit"
                            : "Choose a product first"
                        }
                      />
                    </SelectTrigger>

                    <SelectContent>
                      {selectedVariant?.units.map((unit) => (
                        <SelectItem key={unit.id} value={unit.id}>
                          {unit.name} ({unit.symbol})
                          {unit.isBase ? " — base unit" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="issue-quantity">Issue quantity</Label>

                  <div className="relative">
                    <Input
                      id="issue-quantity"
                      type="text"
                      inputMode="decimal"
                      value={quantity}
                      onChange={(event) => setQuantity(event.target.value)}
                      required
                      maxLength={19}
                      disabled={!selectedUnit || submitting}
                      placeholder="0"
                      aria-invalid={quantityHasError}
                      aria-describedby="issue-quantity-help"
                      className={selectedUnit ? "pr-14" : ""}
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
                id="issue-quantity-help"
                className={`mt-3 flex items-start gap-2 text-xs ${
                  quantityHasError
                    ? "text-destructive"
                    : "text-muted-foreground"
                }`}
              >
                <IconSVG className="mt-px size-3.5 shrink-0">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 11v5M12 7.5v.01" />
                </IconSVG>

                {quantityHasError
                  ? "Enter a number greater than 0, with up to 14 digits and 4 decimal places."
                  : selectedUnit
                    ? selectedUnit.isBase
                      ? `Counting in ${selectedUnit.name} (${selectedUnit.symbol}), the base unit. Up to 4 decimal places.`
                      : `1 ${selectedUnit.symbol} = ${selectedUnit.conversionFactor} base units. Up to 4 decimal places.`
                    : "Up to 14 digits and 4 decimal places."}
              </p>
            </Step>

            {/* 3. REASON */}
            <Step
              number={3}
              title="Why is it leaving?"
              hint="This is kept in the stock history for reporting."
            >
              <div
                role="radiogroup"
                aria-label="Issue reason"
                className="grid gap-2 sm:grid-cols-2"
              >
                {ISSUE_REASONS.map((reason) => {
                  const selected = reason.value === referenceType;

                  return (
                    <button
                      key={reason.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={submitting}
                      onClick={() => setReferenceType(reason.value)}
                      className={`flex items-center gap-3 rounded-lg border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                        selected
                          ? "border-emerald-600 bg-emerald-500/10 ring-1 ring-emerald-600/30"
                          : "hover:bg-muted/50"
                      } disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                      <span
                        className={`flex size-9 shrink-0 items-center justify-center rounded-md ${
                          selected
                            ? "bg-emerald-600 text-white"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        <IconSVG className="size-[18px]">{reason.icon}</IconSVG>
                      </span>

                      <span className="min-w-0">
                        <span className="block text-sm font-medium">
                          {reason.label}
                        </span>

                        <span className="block truncate text-xs text-muted-foreground">
                          {reason.hint}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </Step>

            {/* 4. DETAILS */}
            <Step
              number={4}
              title="Add details"
              hint="Optional. Link a document or explain what happened."
              isLast
            >
              <div className="space-y-1.5">
                <Label htmlFor="issue-reference-id">Reference ID</Label>

                <Input
                  id="issue-reference-id"
                  value={referenceId}
                  onChange={(event) => setReferenceId(event.target.value)}
                  maxLength={36}
                  disabled={submitting}
                  placeholder="UUID"
                  className="font-mono"
                />
              </div>

              <div className="mt-4 space-y-1.5">
                <Label htmlFor="issue-notes">Notes</Label>

                <Textarea
                  id="issue-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  rows={3}
                  maxLength={1000}
                  disabled={submitting}
                  placeholder="e.g. Boxes crushed during delivery"
                  className="resize-none"
                />

                <p className="text-right text-xs tabular-nums text-muted-foreground">
                  {notes.length}/1000
                </p>
              </div>
            </Step>

            <div className="mt-6 flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                The issued quantity is removed from stock at this location.
              </p>

              <Can permissions={INVENTORY_ISSUES_PERMISSIONS.ISSUE_STOCK}>
                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    "Processing..."
                  ) : (
                    <>
                      <IconSVG>
                        <path d="M12 20V9" />
                        <path d="m7 14 5-5 5 5" />
                        <path d="M5 4h14" />
                      </IconSVG>
                      Issue stock
                    </>
                  )}
                </button>
              </Can>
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
                    Issuing stock from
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

                  <div className="rounded-lg bg-emerald-500/10 p-4">
                    <p className="text-xs text-emerald-700 dark:text-emerald-400">
                      Quantity leaving
                    </p>

                    <p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {quantityIsValid ? formatNumber(Number(quantity)) : "—"}

                      {selectedUnit && quantityIsValid && (
                        <span className="ml-1.5 text-sm font-medium">
                          {selectedUnit.symbol}
                        </span>
                      )}
                    </p>

                    {baseEquivalent !== null && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        = {formatNumber(baseEquivalent)}{" "}
                        {baseUnit?.symbol ?? "base units"}
                      </p>
                    )}
                  </div>

                  {selectedReason && (
                    <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                        <IconSVG className="size-[18px]">
                          {selectedReason.icon}
                        </IconSVG>
                      </span>

                      <div>
                        <p className="text-xs text-muted-foreground">Reason</p>

                        <p className="text-sm font-medium">
                          {selectedReason.label}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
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
      )}

      <Can permissions={INVENTORY_ISSUES_PERMISSIONS.ISSUE_STOCK}>
        {/* CONFIRMATION DIALOG */}
        <StockIssueConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          submitting={submitting}
          location={location}
          itemName={selectedVariant?.itemName}
          variantName={selectedVariant?.variantName}
          quantity={quantity}
          quantityIsValid={quantityIsValid}
          unitSymbol={selectedUnit?.symbol}
          baseEquivalent={baseEquivalent}
          baseUnitSymbol={baseUnit?.symbol}
          reasonLabel={selectedReason?.label}
          referenceId={referenceId}
          notes={notes}
          onConfirm={handleConfirmIssue}
        />
      </Can>
    </PageContainer>
  );
}
