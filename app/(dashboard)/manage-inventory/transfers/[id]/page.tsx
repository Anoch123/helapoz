"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";

import { useCurrentUser } from "@/hooks/use-current-user";

import {
  StockTransferStatus,
  useStockTransferDetail,
  useStockTransferOptions,
} from "@/hooks/use-stock-transfers";

type ConfirmState =
  | { kind: "remove"; itemId: string; name: string }
  | { kind: "ship" }
  | { kind: "receive" }
  | { kind: "cancel" }
  | null;

function getStatusClass(status: StockTransferStatus) {
  switch (status) {
    case "DRAFT":
      return "bg-amber-500/10 text-amber-700 dark:text-amber-400";
    case "IN_TRANSIT":
      return "bg-blue-500/10 text-blue-700 dark:text-blue-400";
    case "COMPLETED":
      return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
    case "CANCELLED":
      return "bg-muted text-muted-foreground";
    default:
      return "bg-muted text-muted-foreground";
  }
}

function formatDate(value: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function isValidTransferQuantity(value: string) {
  return (
    /^\d{1,14}(\.\d{1,4})?$/.test(value) &&
    Number.isFinite(Number(value)) &&
    Number(value) > 0
  );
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
  title,
  children,
}: {
  tone: "error" | "success" | "warning";
  title?: string;
  children: ReactNode;
}) {
  const styles = {
    error: "border-destructive/30 bg-destructive/5 text-destructive",
    success:
      "border-emerald-600/25 bg-emerald-600/5 text-emerald-700 dark:text-emerald-400",
    warning:
      "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  }[tone];

  return (
    <div
      role={tone === "success" ? "status" : "alert"}
      className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${styles}`}
    >
      <Icon className="mt-0.5 size-4 shrink-0">
        <circle cx="12" cy="12" r="9" />
        {tone === "success" ? (
          <path d="m8.5 12.5 2.5 2.5 4.5-5" />
        ) : (
          <path d="M12 8v5M12 16.5v.01" />
        )}
      </Icon>
      <div className="min-w-0 flex-1 space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        {children}
      </div>
    </div>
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

function LocationEnd({
  label,
  name,
  code,
  selected,
}: {
  label: string;
  name?: string;
  code?: string | null;
  selected: boolean;
}) {
  return (
    <div
      className={`min-w-0 flex-1 rounded-xl border p-4 ${
        selected
          ? "border-emerald-500 bg-gradient-to-br from-emerald-500/[0.09] via-card to-card ring-2 ring-emerald-500/20"
          : "bg-card"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{label}</p>
        {selected && (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-xs font-medium text-white">
            <Icon className="size-3">
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </Icon>
            Selected
          </span>
        )}
      </div>

      <p className="mt-2 truncate text-lg font-semibold">
        {name ?? "Unavailable"}
      </p>

      {code && (
        <span className="mt-1.5 inline-block rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
          {code}
        </span>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function StockTransferDetailPage() {
  const params = useParams<{ id: string }>();
  const transferId = params.id;

  const currentUser = useCurrentUser();
  const activeLocation = currentUser.activeInventoryLocation ?? null;
  const activeLocationId = activeLocation?.id ?? "";

  const {
    transfer,
    items,
    loading,
    submitting,
    error,
    successMessage,
    fetchTransfer,
    addItem,
    updateItem,
    removeItem,
    shipTransfer,
    receiveTransfer,
    cancelTransfer,
  } = useStockTransferDetail(transferId);

  const {
    variants,
    loading: optionsLoading,
    error: optionsError,
  } = useStockTransferOptions();

  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [editingQuantities, setEditingQuantities] = useState<
    Record<string, string>
  >({});
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  async function handleAddItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      optionsError ||
      !selectedVariantId ||
      !isValidTransferQuantity(quantity)
    ) {
      return;
    }

    const result = await addItem({
      variantId: selectedVariantId,
      quantity,
    });

    if (result.success) {
      setSelectedVariantId("");
      setQuantity("1");
    }
  }

  async function handleUpdateItem(itemId: string) {
    const nextQuantity = editingQuantities[itemId];

    if (!isValidTransferQuantity(nextQuantity ?? "")) {
      return;
    }

    const result = await updateItem(itemId, {
      quantity: nextQuantity,
    });

    if (result.success) {
      setEditingQuantities((current) => {
        const updated = { ...current };
        delete updated[itemId];
        return updated;
      });
    }
  }

  async function runConfirmedAction() {
    if (!confirm) return;

    try {
      if (confirm.kind === "remove") {
        await removeItem(confirm.itemId);
      } else if (confirm.kind === "ship") {
        await shipTransfer();
      } else if (confirm.kind === "receive") {
        await receiveTransfer();
      } else {
        await cancelTransfer();
      }
    } finally {
      setConfirm(null);
    }
  }

  /* ----------------------------- loading / empty ---------------------------- */

  if (loading && !transfer) {
    return (
      <div
        className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-8"
        aria-busy="true"
      >
        <div className="h-5 w-36 animate-pulse rounded bg-muted" />
        <div className="h-9 w-64 animate-pulse rounded-md bg-muted" />
        <div className="h-28 animate-pulse rounded-xl border bg-muted/40" />
        <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
          <div className="h-72 animate-pulse rounded-xl border bg-muted/40" />
          <div className="h-72 animate-pulse rounded-xl border bg-muted/40" />
        </div>
      </div>
    );
  }

  if (!transfer) {
    return (
      <div className="mx-auto w-full max-w-6xl p-4 md:p-8">
        <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <Icon className="size-6">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v5M12 16.5v.01" />
            </Icon>
          </div>
          <p className="mt-4 font-medium">Transfer not found</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {error || "It may have been removed, or the link is incorrect."}
          </p>
          <Link
            href="/manage-inventory/transfers"
            className={`${primaryButton} mt-5`}
          >
            Back to stock transfers
          </Link>
        </div>
      </div>
    );
  }

  /* --------------------------------- state ---------------------------------- */

  const isDraft = transfer.status === "DRAFT";
  const isInTransit = transfer.status === "IN_TRANSIT";
  const isCompleted = transfer.status === "COMPLETED";
  const isCancelled = transfer.status === "CANCELLED";

  const isSourceLocation =
    Boolean(activeLocationId) &&
    activeLocationId === transfer.source_location_id;

  const isDestinationLocation =
    Boolean(activeLocationId) &&
    activeLocationId === transfer.destination_location_id;

  // Draft management and shipping belong to the source location.
  const canManageDraft = isDraft && isSourceLocation;

  // Receiving belongs exclusively to the destination location.
  const canReceive = isInTransit && isDestinationLocation;

  const availableVariants = variants.filter(
    (variant) =>
      variant.canTransfer &&
      !items.some((item) => item.variant_id === variant.id),
  );

  const quantityHasError =
    quantity.trim() !== "" && !isValidTransferQuantity(quantity);

  const timeline = [
    {
      label: "Created",
      date: transfer.created_at,
      done: true,
    },
    {
      label: "Shipped",
      date: transfer.shipped_at,
      done: Boolean(transfer.shipped_at),
    },
    {
      label: "Completed",
      date: transfer.completed_at,
      done: isCompleted || Boolean(transfer.completed_at),
    },
  ];

  const currentStepIndex = isCancelled
    ? -1
    : timeline.findIndex((step) => !step.done);

  /* --------------------------------- content -------------------------------- */

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-8">
      {/* HEADER */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/manage-inventory/transfers"
            className="inline-flex items-center gap-1 rounded text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Icon className="size-3.5">
              <path d="m15 6-6 6 6 6" />
            </Icon>
            Stock transfers
          </Link>

          <h1 className="mt-2 font-mono text-2xl font-semibold tracking-tight md:text-3xl">
            {transfer.transfer_number}
          </h1>

          <p className="mt-1.5 text-sm text-muted-foreground">
            Move stock from one inventory location to another.
          </p>
        </div>

        <span
          className={`inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-sm font-medium capitalize ${getStatusClass(transfer.status)}`}
        >
          <span
            className="size-1.5 rounded-full bg-current"
            aria-hidden="true"
          />
          {transfer.status.replaceAll("_", " ").toLowerCase()}
        </span>
      </header>

      {/* LOCATION-AWARE GUIDANCE */}
      {isDraft && !isSourceLocation && (
        <Banner tone="warning" title="This draft belongs to another source location.">
          <p>
            The source is{" "}
            <strong>{transfer.sourceLocation?.name ?? "Unavailable"}</strong>.
            Switch your active inventory location to the source location to add
            products, edit quantities, ship, or cancel this transfer.
          </p>
        </Banner>
      )}

      {isInTransit && !isDestinationLocation && (
        <Banner
          tone="warning"
          title="This transfer is waiting to be received at its destination."
        >
          <p>
            The destination is{" "}
            <strong>
              {transfer.destinationLocation?.name ?? "Unavailable"}
            </strong>
            . Your currently selected location is not the destination.
          </p>
          <p>
            Switch your active inventory location to{" "}
            <strong>
              {transfer.destinationLocation?.name ?? "the destination location"}
            </strong>{" "}
            using the top-bar location selector to receive this stock.
          </p>
        </Banner>
      )}

      {canReceive && (
        <Banner tone="success" title="Destination location selected.">
          <p>
            You are currently working in the destination location. You can
            confirm receipt when the stock physically arrives.
          </p>
        </Banner>
      )}

      {error && <Banner tone="error">{error}</Banner>}
      {optionsError && canManageDraft && (
        <Banner tone="error">{optionsError}</Banner>
      )}
      {successMessage && <Banner tone="success">{successMessage}</Banner>}

      {/* ROUTE */}
      <section
        aria-label="Transfer route"
        className="flex flex-col items-stretch gap-3 md:flex-row md:items-center"
      >
        <LocationEnd
          label="From (source)"
          name={transfer.sourceLocation?.name}
          code={transfer.sourceLocation?.location_code}
          selected={isSourceLocation}
        />

        <div
          aria-hidden="true"
          className="flex shrink-0 items-center justify-center text-muted-foreground"
        >
          <span className="flex size-10 items-center justify-center rounded-full border bg-card">
            <Icon className="size-5 rotate-90 md:rotate-0">
              <path d="M5 12h14" />
              <path d="m13 6 6 6-6 6" />
            </Icon>
          </span>
        </div>

        <LocationEnd
          label="To (destination)"
          name={transfer.destinationLocation?.name}
          code={transfer.destinationLocation?.location_code}
          selected={isDestinationLocation}
        />
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        {/* MAIN COLUMN */}
        <div className="min-w-0 space-y-6">
          {/* ITEMS */}
          <section className="overflow-hidden rounded-xl border bg-card">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <h2 className="font-semibold">Transfer items</h2>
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
                <p className="mt-4 font-medium">No products yet</p>
                <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                  {canManageDraft
                    ? "Add a product below to start building this transfer."
                    : "No products were added to this transfer."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="border-b text-xs text-muted-foreground">
                    <tr>
                      <th className="px-5 py-3 font-medium">Product</th>
                      <th className="px-4 py-3 font-medium">SKU</th>
                      <th className="px-4 py-3 font-medium">Quantity</th>
                      {canManageDraft && (
                        <th className="px-5 py-3 text-right font-medium">
                          <span className="sr-only">Actions</span>
                        </th>
                      )}
                    </tr>
                  </thead>

                  <tbody className="divide-y">
                    {items.map((item) => {
                      const variant = item.variant;
                      const editedQuantity = editingQuantities[item.id];
                      const currentQuantity =
                        editedQuantity ?? String(item.quantity);

                      const hasChanged =
                        editedQuantity !== undefined &&
                        Number(editedQuantity) !== Number(item.quantity);

                      const rowInvalid =
                        editedQuantity !== undefined &&
                        !isValidTransferQuantity(currentQuantity);

                      const productName = `${variant?.itemName ?? "Unavailable product"} — ${
                        variant?.variant_name ?? "Unavailable variant"
                      }`;

                      return (
                        <tr key={item.id} className="hover:bg-muted/30">
                          <td className="min-w-48 px-5 py-3">
                            <p className="font-medium">
                              {variant?.itemName ?? "Unavailable product"}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {variant?.variant_name ?? "Unavailable variant"}
                            </p>
                          </td>

                          <td className="whitespace-nowrap px-4 py-3">
                            {variant?.sku ? (
                              <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                                {variant.sku}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>

                          <td className="whitespace-nowrap px-4 py-3">
                            {canManageDraft ? (
                              <div className="relative w-36">
                                <input
                                  type="number"
                                  min="0.0001"
                                  max="99999999999999.9999"
                                  step="0.0001"
                                  value={currentQuantity}
                                  onChange={(event) =>
                                    setEditingQuantities((current) => ({
                                      ...current,
                                      [item.id]: event.target.value,
                                    }))
                                  }
                                  disabled={submitting}
                                  aria-label={`Quantity for ${productName}`}
                                  aria-invalid={rowInvalid}
                                  className={`${inputClass} ${
                                    variant?.baseUnit ? "pr-12" : ""
                                  } ${hasChanged ? "border-emerald-600" : ""}`}
                                />
                                {variant?.baseUnit?.symbol && (
                                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                                    {variant.baseUnit.symbol}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="font-semibold tabular-nums">
                                {item.quantity}{" "}
                                <span className="font-normal text-muted-foreground">
                                  {variant?.baseUnit?.symbol ?? ""}
                                </span>
                              </span>
                            )}
                          </td>

                          {canManageDraft && (
                            <td className="whitespace-nowrap px-5 py-3 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => void handleUpdateItem(item.id)}
                                  disabled={
                                    submitting ||
                                    !hasChanged ||
                                    !isValidTransferQuantity(currentQuantity)
                                  }
                                  className="rounded-md px-3 py-1.5 text-sm font-medium text-emerald-700 hover:bg-emerald-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:cursor-not-allowed disabled:opacity-40 dark:text-emerald-400"
                                >
                                  Save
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
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* ADD PRODUCT */}
          {canManageDraft && (
            <section className="rounded-xl border bg-card p-5 md:p-6">
              <h2 className="font-semibold">Add products</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Choose a product variant and the quantity to move. Quantities use
                the product&apos;s base unit.
              </p>

              {optionsLoading ? (
                <div className="mt-5 h-20 animate-pulse rounded-lg bg-muted/40" />
              ) : (
                <form onSubmit={handleAddItem} className="mt-5">
                  <div className="grid gap-3 sm:grid-cols-[1fr_9rem_auto] sm:items-end">
                    <div className="min-w-0 space-y-1.5">
                      <label
                        htmlFor="transfer-variant"
                        className="text-sm font-medium"
                      >
                        Product variant
                      </label>
                      <select
                        id="transfer-variant"
                        value={selectedVariantId}
                        onChange={(event) =>
                          setSelectedVariantId(event.target.value)
                        }
                        required
                        disabled={submitting || !!optionsError}
                        className={inputClass}
                      >
                        <option value="">Select product variant</option>

                        {availableVariants.map((variant) => (
                          <option key={variant.id} value={variant.id}>
                            {variant.itemName} — {variant.variantName}
                            {variant.sku ? ` (${variant.sku})` : ""}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="transfer-quantity"
                        className="text-sm font-medium"
                      >
                        Quantity
                      </label>
                      <input
                        id="transfer-quantity"
                        type="number"
                        value={quantity}
                        onChange={(event) => setQuantity(event.target.value)}
                        min="0.0001"
                        max="99999999999999.9999"
                        step="0.0001"
                        required
                        disabled={submitting}
                        placeholder="0"
                        aria-invalid={quantityHasError}
                        className={inputClass}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={
                        submitting ||
                        optionsLoading ||
                        !!optionsError ||
                        !selectedVariantId ||
                        !isValidTransferQuantity(quantity)
                      }
                      className={primaryButton}
                    >
                      <Icon>
                        <path d="M12 5v14M5 12h14" />
                      </Icon>
                      Add product
                    </button>
                  </div>

                  {quantityHasError && (
                    <p className="mt-2 text-xs text-destructive">
                      Enter a number greater than 0, with up to 14 digits and 4
                      decimal places.
                    </p>
                  )}
                </form>
              )}

              {!optionsLoading &&
                !optionsError &&
                availableVariants.length === 0 && (
                  <p className="mt-4 rounded-lg border border-dashed px-4 py-4 text-center text-sm text-muted-foreground">
                    No additional eligible product variants are available.
                  </p>
                )}
            </section>
          )}
        </div>

        {/* SIDE COLUMN */}
        <aside className="space-y-4 lg:sticky lg:top-6">
          {/* YOUR LOCATION */}
          {activeLocation ? (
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
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-lime-200 opacity-75 motion-reduce:animate-none" />
                    <span className="relative inline-flex size-2 rounded-full bg-lime-200" />
                  </span>
                  Currently selected
                </span>

                <p className="mt-3 truncate text-xl font-semibold tracking-tight">
                  {activeLocation.name}
                </p>
                <span className="mt-2 inline-block rounded-md bg-black/20 px-2 py-0.5 font-mono text-xs">
                  {activeLocation.locationCode || "No location code"}
                </span>

                <p className="mt-3 text-xs text-white/80">
                  {isSourceLocation
                    ? "You are working at the source of this transfer."
                    : isDestinationLocation
                      ? "You are working at the destination of this transfer."
                      : "This location is not part of this transfer."}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-2xl border border-dashed border-destructive/40 bg-destructive/5 p-5">
              <Icon className="mt-0.5 size-5 shrink-0 text-destructive">
                <path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11Z" />
                <circle cx="12" cy="10" r="2.5" />
              </Icon>
              <div>
                <p className="font-semibold text-destructive">
                  No location selected
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Select a location from the top bar before managing this
                  transfer.
                </p>
              </div>
            </div>
          )}

          {/* PROGRESS */}
          <div className="rounded-xl border bg-card p-5">
            <h2 className="text-sm font-semibold">Progress</h2>

            <ol className="mt-4">
              {timeline.map((step, index) => {
                const isCurrent = index === currentStepIndex;
                const isLast = index === timeline.length - 1;

                return (
                  <li key={step.label} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span
                        className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${
                          step.done
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : isCurrent
                              ? "border-emerald-600 bg-background"
                              : "border-muted-foreground/30 bg-background"
                        }`}
                      >
                        {step.done && (
                          <Icon className="size-3.5">
                            <path d="m5 12.5 4.5 4.5L19 7.5" />
                          </Icon>
                        )}
                        {isCurrent && (
                          <span className="size-2 rounded-full bg-emerald-600" />
                        )}
                      </span>
                      {!isLast && (
                        <span
                          aria-hidden="true"
                          className={`my-1 w-0.5 flex-1 ${
                            step.done ? "bg-emerald-600" : "bg-border"
                          }`}
                        />
                      )}
                    </div>

                    <div className={`min-w-0 ${isLast ? "" : "pb-5"}`}>
                      <p
                        className={`text-sm font-medium leading-6 ${
                          step.done || isCurrent
                            ? ""
                            : "text-muted-foreground"
                        }`}
                      >
                        {step.label}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {step.done
                          ? formatDate(step.date)
                          : isCurrent
                            ? "Up next"
                            : "Pending"}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>

            {isCancelled && (
              <p className="mt-4 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
                This transfer was cancelled.
              </p>
            )}

            {transfer.notes && (
              <div className="mt-4 border-t pt-4">
                <p className="text-xs text-muted-foreground">Notes</p>
                <p className="mt-1 whitespace-pre-wrap text-sm">
                  {transfer.notes}
                </p>
              </div>
            )}
          </div>

          {/* ACTIONS */}
          <div className="rounded-xl border bg-card p-5">
            <h2 className="text-sm font-semibold">Actions</h2>

            <div className="mt-4 flex flex-col gap-2">
              {canManageDraft && (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirm({ kind: "ship" })}
                    disabled={submitting || items.length === 0}
                    className={primaryButton}
                  >
                    <Icon>
                      <path d="M3 7h11v9H3z" />
                      <path d="M14 10h4l3 3v3h-7" />
                      <circle cx="7" cy="18" r="1.6" />
                      <circle cx="17" cy="18" r="1.6" />
                    </Icon>
                    {submitting ? "Processing..." : "Ship transfer"}
                  </button>

                  {items.length === 0 && (
                    <p className="text-center text-xs text-muted-foreground">
                      Add at least one product to ship.
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => setConfirm({ kind: "cancel" })}
                    disabled={submitting}
                    className="inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancel transfer
                  </button>
                </>
              )}

              {canReceive && (
                <button
                  type="button"
                  onClick={() => setConfirm({ kind: "receive" })}
                  disabled={submitting}
                  className={primaryButton}
                >
                  <Icon>
                    <path d="M12 4v11" />
                    <path d="m7 10 5 5 5-5" />
                    <path d="M5 20h14" />
                  </Icon>
                  {submitting ? "Processing..." : "Receive transfer"}
                </button>
              )}

              {isCompleted && (
                <p className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
                  This transfer has been completed.
                </p>
              )}

              {isCancelled && (
                <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
                  This transfer has been cancelled.
                </p>
              )}

              {!canManageDraft &&
                !canReceive &&
                !isCompleted &&
                !isCancelled && (
                  <p className="text-sm text-muted-foreground">
                    No actions are available from your selected location.
                  </p>
                )}

              <button
                type="button"
                onClick={() => void fetchTransfer()}
                disabled={loading || submitting}
                className={secondaryButton}
              >
                <Icon className={`size-4 ${loading ? "animate-spin" : ""}`}>
                  <path d="M20 12a8 8 0 1 1-2.3-5.7" />
                  <path d="M20 4v5h-5" />
                </Icon>
                Refresh
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* CONFIRM DIALOG */}
      {confirm && (
        <Modal
          title={
            confirm.kind === "remove"
              ? "Remove this product?"
              : confirm.kind === "ship"
                ? "Ship this transfer?"
                : confirm.kind === "receive"
                  ? "Confirm receipt?"
                  : "Cancel this draft transfer?"
          }
          description={
            confirm.kind === "remove"
              ? `"${confirm.name}" will be removed from the transfer.`
              : confirm.kind === "ship"
                ? "Stock will be deducted from the source location."
                : confirm.kind === "receive"
                  ? "Stock will be added to the destination location."
                  : "This operation cannot be undone."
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
              className={
                confirm.kind === "remove" || confirm.kind === "cancel"
                  ? dangerButton
                  : primaryButton
              }
            >
              {submitting
                ? "Working..."
                : confirm.kind === "remove"
                  ? "Remove product"
                  : confirm.kind === "ship"
                    ? "Ship transfer"
                    : confirm.kind === "receive"
                      ? "Receive transfer"
                      : "Cancel transfer"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}