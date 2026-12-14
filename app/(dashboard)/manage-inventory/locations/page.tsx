"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";

import { useCurrentUser } from "@/hooks/use-current-user";

import {
  useInventoryLocationManagement,
  type CreateInventoryLocationInput,
  type ManagedInventoryLocation,
  type UpdateInventoryLocationInput,
} from "@/hooks/use-inventory-location-management";

type LocationType = "STORE" | "WAREHOUSE" | "BRANCH" | "OTHER";
type Tab = "active" | "archived";
type ConfirmState = {
  kind: "archive" | "default";
  location: ManagedInventoryLocation;
} | null;

const LOCATION_TYPES: { value: LocationType; label: string }[] = [
  { value: "STORE", label: "Store" },
  { value: "WAREHOUSE", label: "Warehouse" },
  { value: "BRANCH", label: "Branch" },
  { value: "OTHER", label: "Other" },
];

const typeLabel = (type: string) =>
  LOCATION_TYPES.find((t) => t.value === type)?.label ?? type;

/* -------------------------------------------------------------------------- */
/* Formatters                                                                 */
/* -------------------------------------------------------------------------- */

function formatPrice(amount: number | string, currency: string): string {
  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount)) return "—";

  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
    }).format(numericAmount);
  } catch {
    return `${currency} ${numericAmount.toFixed(2)}`;
  }
}

function formatDate(value: string | null): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

/* -------------------------------------------------------------------------- */
/* Icons (inline, no extra dependency)                                        */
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

function TypeIcon({ type }: { type: string }) {
  switch (type) {
    case "WAREHOUSE":
      return (
        <Icon className="size-5">
          <path d="M3 21V9l9-5 9 5v12" />
          <path d="M7 21v-8h10v8" />
          <path d="M7 16.5h10" />
        </Icon>
      );
    case "BRANCH":
      return (
        <Icon className="size-5">
          <circle cx="6" cy="5" r="2" />
          <circle cx="6" cy="19" r="2" />
          <circle cx="18" cy="9" r="2" />
          <path d="M6 7v10" />
          <path d="M18 11c0 4-6 3-12 6" />
        </Icon>
      );
    case "OTHER":
      return (
        <Icon className="size-5">
          <path d="M21 8 12 3 3 8l9 5 9-5Z" />
          <path d="M3 8v8l9 5 9-5V8" />
        </Icon>
      );
    default:
      return (
        <Icon className="size-5">
          <path d="M4 9 5.5 4h13L20 9" />
          <path d="M4 9v11h16V9" />
          <path d="M9 20v-6h6v6" />
          <path d="M4 9c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3" />
        </Icon>
      );
  }
}

/* -------------------------------------------------------------------------- */
/* Small building blocks                                                      */
/* -------------------------------------------------------------------------- */

function StatusLabel({ status }: { status: string }) {
  const tone =
    status === "ACTIVE" || status === "PAID"
      ? "bg-green-500/10 text-green-700 dark:text-green-400"
      : status === "ARCHIVED"
        ? "bg-muted text-muted-foreground"
        : status === "FAILED" || status === "CANCELLED" || status === "REJECTED"
          ? "bg-red-500/10 text-red-700 dark:text-red-400"
          : "bg-amber-500/10 text-amber-700 dark:text-amber-400";

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium capitalize ${tone}`}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {status.replaceAll("_", " ").toLowerCase()}
    </span>
  );
}

function Pill({
  children,
  tone = "muted",
}: {
  children: ReactNode;
  tone?: "muted" | "primary" | "blue";
}) {
  const styles = {
    muted: "bg-muted text-muted-foreground",
    primary: "bg-primary/10 text-primary",
    blue: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  }[tone];

  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${styles}`}
    >
      {children}
    </span>
  );
}

function Stat({
  label,
  value,
  hint,
  accent = "bg-primary",
}: {
  label: string;
  value: number;
  hint: string;
  accent?: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-xl border bg-card px-4 py-4 sm:px-5">
      <span
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-1 ${accent}`}
      />
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl">
        {value}
      </p>
      <p className="mt-1 hidden text-xs text-muted-foreground sm:block">
        {hint}
      </p>
    </div>
  );
}

function Banner({
  tone,
  children,
  onDismiss,
}: {
  tone: "error" | "success";
  children: ReactNode;
  onDismiss?: () => void;
}) {
  const styles =
    tone === "error"
      ? "border-destructive/30 bg-destructive/5 text-destructive"
      : "border-green-600/25 bg-green-600/5 text-green-700 dark:text-green-400";

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${styles}`}
    >
      <Icon className="mt-0.5 size-4 shrink-0">
        {tone === "error" ? (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16.5v.01" />
          </>
        ) : (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="m8.5 12.5 2.5 2.5 4.5-5" />
          </>
        )}
      </Icon>
      <div className="min-w-0 flex-1">{children}</div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="-m-1 rounded p-1 opacity-70 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
        >
          <Icon>
            <path d="M6 6l12 12M18 6 6 18" />
          </Icon>
        </button>
      )}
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
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border bg-background shadow-xl sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            {description && (
              <p className="mt-1 text-sm text-muted-foreground">
                {description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-m-1.5 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Icon>
              <path d="M6 6l12 12M18 6 6 18" />
            </Icon>
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

const inputClass =
  "w-full rounded-md border bg-background px-3 py-2 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/30 disabled:opacity-60";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

/* -------------------------------------------------------------------------- */
/* Location card                                                              */
/* -------------------------------------------------------------------------- */

function LocationCard({
  location,
  isCurrent,
  isSubmitting,
  onEdit,
  onArchive,
  onReactivate,
  onSetDefault,
}: {
  location: ManagedInventoryLocation;
  isCurrent: boolean;
  isSubmitting: boolean;
  onEdit: (location: ManagedInventoryLocation) => void;
  onArchive: (location: ManagedInventoryLocation) => void;
  onReactivate: (location: ManagedInventoryLocation) => void;
  onSetDefault: (location: ManagedInventoryLocation) => void;
}) {
  const isActive = location.status === "ACTIVE";

  return (
    <article
      className={`relative flex flex-col overflow-hidden rounded-xl border bg-card p-5 transition-colors ${
        isCurrent
          ? "border-emerald-500 bg-gradient-to-br from-emerald-500/[0.09] via-card to-card shadow-md ring-2 ring-emerald-500/20"
          : ""
      } ${isActive ? "" : "opacity-90"}`}
    >
      {isCurrent && (
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-1.5 bg-emerald-500"
        />
      )}

      <div className="flex items-start gap-4">
        <div
          className={`flex size-11 shrink-0 items-center justify-center rounded-lg ${
            isActive
              ? "bg-primary/10 text-primary"
              : "bg-muted text-muted-foreground"
          }`}
        >
          <TypeIcon type={location.locationType} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="truncate text-base font-semibold">
              {location.name}
            </h3>
            {isCurrent && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-xs font-medium text-white">
                <Icon className="size-3">
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </Icon>
                Selected
              </span>
            )}
            {location.isDefault && <Pill tone="primary">Shop default</Pill>}
          </div>

          <p className="mt-0.5 font-mono text-xs text-muted-foreground">
            {location.locationCode}
          </p>
        </div>

        <StatusLabel status={location.status} />
      </div>

      {location.description && (
        <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
          {location.description}
        </p>
      )}

      <dl className="mt-4 grid grid-cols-3 gap-3 rounded-lg bg-muted/40 px-4 py-3 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Type</dt>
          <dd className="mt-0.5 font-medium">
            {typeLabel(location.locationType)}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-muted-foreground">Negative stock</dt>
          <dd className="mt-0.5 font-medium">
            {location.allowNegativeStock ? "Allowed" : "Not allowed"}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-muted-foreground">Created</dt>
          <dd className="mt-0.5 font-medium">
            {formatDate(location.createdAt)}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap gap-2">
        {isActive && (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onEdit(location)}
            className={secondaryButton}
          >
            <Icon>
              <path d="M4 20h4L19 9l-4-4L4 16v4Z" />
              <path d="m13.5 6.5 4 4" />
            </Icon>
            Edit
          </button>
        )}

        {isActive && !location.isDefault && (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onSetDefault(location)}
            className={secondaryButton}
          >
            <Icon>
              <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />
            </Icon>
            Make shop default
          </button>
        )}

        {isActive && !location.isDefault && (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onArchive(location)}
            className="ml-auto inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Icon>
              <path d="M3 5h18v4H3z" />
              <path d="M5 9v10h14V9" />
              <path d="M10 13h4" />
            </Icon>
            Archive
          </button>
        )}

        {!isActive && (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onReactivate(location)}
            className={secondaryButton}
          >
            <Icon>
              <path d="M4 12a8 8 0 1 0 3-6.2" />
              <path d="M4 4v4h4" />
            </Icon>
            Reactivate
          </button>
        )}
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function InventoryLocationsPage() {
  const currentUser = useCurrentUser();

  // This is the user's current working location selected in the top bar.
  const activeLocation = currentUser.activeInventoryLocation ?? null;
  const activeLocationId = activeLocation?.id ?? "";

  const {
    locations,
    purchases,
    isLoading,
    isSubmitting,
    error,
    refresh,
    createLocation,
    updateLocation,
    archiveLocation,
    reactivateLocation,
    setDefaultLocation,
  } = useInventoryLocationManagement();

  const [showForm, setShowForm] = useState(false);
  const [editingLocationId, setEditingLocationId] = useState<string | null>(
    null,
  );

  const [locationCode, setLocationCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [locationType, setLocationType] = useState<LocationType>("STORE");
  const [allowNegativeStock, setAllowNegativeStock] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [tab, setTab] = useState<Tab>("active");
  const [query, setQuery] = useState("");
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  const activeLocations = locations.filter(
    (location) => location.status === "ACTIVE",
  );

  const archivedLocations = locations.filter(
    (location) => location.status === "ARCHIVED",
  );

  const selectedDetails =
    locations.find((location) => location.id === activeLocationId) ?? null;

  const visibleLocations = useMemo(() => {
    const source = tab === "active" ? activeLocations : archivedLocations;
    const term = query.trim().toLowerCase();

    if (!term) return source;

    return source.filter(
      (location) =>
        location.name.toLowerCase().includes(term) ||
        location.locationCode.toLowerCase().includes(term),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locations, tab, query]);

  function resetForm() {
    setEditingLocationId(null);
    setLocationCode("");
    setName("");
    setDescription("");
    setLocationType("STORE");
    setAllowNegativeStock(false);
    setFormError(null);
  }

  function handleOpenCreateForm() {
    resetForm();
    setSuccessMessage(null);
    setShowForm(true);
  }

  function handleCloseForm() {
    if (isSubmitting) return;

    setShowForm(false);
    resetForm();
  }

  function handleEditLocation(location: ManagedInventoryLocation) {
    if (location.status !== "ACTIVE") return;

    setEditingLocationId(location.id);
    setLocationCode(location.locationCode);
    setName(location.name);
    setDescription(location.description ?? "");
    setLocationType(location.locationType);
    setAllowNegativeStock(location.allowNegativeStock);

    setFormError(null);
    setSuccessMessage(null);
    setShowForm(true);
  }

  async function handleSaveLocation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setFormError(null);
    setSuccessMessage(null);

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();

    if (!trimmedName) {
      setFormError("Location name is required.");
      return;
    }

    if (!editingLocationId && !locationCode.trim()) {
      setFormError("Location code is required.");
      return;
    }

    try {
      if (editingLocationId) {
        const input: UpdateInventoryLocationInput = {
          name: trimmedName,
          description: trimmedDescription || null,
          locationType,
          allowNegativeStock,
        };

        await updateLocation(editingLocationId, input);

        setSuccessMessage("Inventory location updated successfully.");
      } else {
        const input: CreateInventoryLocationInput = {
          locationCode: locationCode.trim(),
          name: trimmedName,
          description: trimmedDescription || null,
          locationType,
          allowNegativeStock,
        };

        const purchase = await createLocation(input);

        const status = purchase.purchase_status;

        setSuccessMessage(
          status === "ACTIVE"
            ? "Inventory location created successfully."
            : "Purchase request created. Payment confirmation is required before the location becomes active.",
        );
      }

      setShowForm(false);
      resetForm();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Unable to save inventory location.",
      );
    }
  }

  async function runConfirmedAction() {
    if (!confirm) return;

    const { kind, location } = confirm;

    setSuccessMessage(null);

    try {
      if (kind === "archive") {
        await archiveLocation(location.id);
        setSuccessMessage("Inventory location archived successfully.");
      } else {
        await setDefaultLocation(location.id);
        setSuccessMessage("Shop default inventory location updated.");
      }
    } catch {
      // The hook exposes the operation error.
    } finally {
      setConfirm(null);
    }
  }

  async function handleReactivate(location: ManagedInventoryLocation) {
    setSuccessMessage(null);

    try {
      await reactivateLocation(location.id);
      setSuccessMessage("Inventory location reactivated successfully.");
    } catch {
      // The hook exposes the operation error.
    }
  }

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "active", label: "Active", count: activeLocations.length },
    { id: "archived", label: "Archived", count: archivedLocations.length },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 p-4 md:p-8">
      {/* HEADER */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Inventory locations
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
            Manage the stores, warehouses and branches where your shop keeps
            stock.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={isLoading || isSubmitting}
            className={secondaryButton}
          >
            <Icon className={`size-4 ${isLoading ? "animate-spin" : ""}`}>
              <path d="M20 12a8 8 0 1 1-2.3-5.7" />
              <path d="M20 4v5h-5" />
            </Icon>
            Refresh
          </button>

          <button
            type="button"
            onClick={handleOpenCreateForm}
            disabled={isSubmitting}
            className={primaryButton}
          >
            <Icon>
              <path d="M12 5v14M5 12h14" />
            </Icon>
            Add location
          </button>
        </div>
      </header>

      {/* MESSAGES */}
      {(error || successMessage || (formError && !showForm)) && (
        <div className="space-y-3">
          {error && <Banner tone="error">{error}</Banner>}
          {formError && !showForm && (
            <Banner tone="error" onDismiss={() => setFormError(null)}>
              {formError}
            </Banner>
          )}
          {successMessage && (
            <Banner tone="success" onDismiss={() => setSuccessMessage(null)}>
              {successMessage}
            </Banner>
          )}
        </div>
      )}

      {/* SELECTED LOCATION */}
      {activeLocation ? (
        <section
          aria-label="Your selected location"
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-green-500 p-6 text-white shadow-lg ring-1 ring-emerald-400/40 md:p-8"
        >
          {/* decoration */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-white/10 blur-sm"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 right-40 size-60 rounded-full bg-white/[0.06]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:22px_22px]"
          />

          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-start gap-5">
              <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 shadow-inner ring-1 ring-white/25 backdrop-blur-md md:size-20">
                <div className="scale-125">
                  <TypeIcon
                    type={selectedDetails?.locationType ?? "STORE"}
                  />
                </div>
              </div>

              <div className="min-w-0">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium ring-1 ring-white/25 backdrop-blur-md">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-lime-200 opacity-75 motion-reduce:animate-none" />
                    <span className="relative inline-flex size-2 rounded-full bg-lime-200" />
                  </span>
                  Currently selected
                </span>

                <h2 className="mt-3 truncate text-2xl font-semibold tracking-tight md:text-4xl">
                  {activeLocation.name}
                </h2>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-black/20 px-2 py-0.5 font-mono text-xs">
                    {activeLocation.locationCode || "No code"}
                  </span>

                  {selectedDetails?.isDefault && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-white/20 px-2 py-0.5 text-xs font-medium">
                      <Icon className="size-3">
                        <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />
                      </Icon>
                      Shop default
                    </span>
                  )}
                </div>

                <p className="mt-4 max-w-md text-sm text-white/85">
                  This is your working location from the top bar. Changing it
                  does not change the shop default.
                </p>
              </div>
            </div>

            {selectedDetails && (
              <dl className="grid shrink-0 grid-cols-3 gap-3 text-sm lg:w-[26rem]">
                {[
                  ["Type", typeLabel(selectedDetails.locationType)],
                  [
                    "Negative stock",
                    selectedDetails.allowNegativeStock
                      ? "Allowed"
                      : "Not allowed",
                  ],
                  ["Created", formatDate(selectedDetails.createdAt)],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-xl bg-white/12 p-3 ring-1 ring-white/20 backdrop-blur-md"
                  >
                    <dt className="text-xs text-white/75">
                      {label}
                    </dt>
                    <dd className="mt-1 font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </section>
      ) : (
        <section className="flex items-start gap-4 rounded-2xl border border-dashed border-destructive/40 bg-destructive/5 p-6">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <Icon className="size-5">
              <path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11Z" />
              <circle cx="12" cy="10" r="2.5" />
            </Icon>
          </div>
          <div>
            <p className="font-semibold text-destructive">
              No location selected
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Choose an active inventory location from the top bar to start
              working.
            </p>
          </div>
        </section>
      )}

      {/* LOCATIONS */}
      <section className="space-y-4" aria-labelledby="locations-heading">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="locations-heading" className="text-lg font-semibold">
              Locations
            </h2>
            <p className="text-sm text-muted-foreground">
              Archived locations are left out of stock operations.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Icon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </Icon>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name or code"
              aria-label="Search locations"
              className={`${inputClass} pl-9`}
            />
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Location status"
          className="inline-flex rounded-lg bg-muted p-1"
        >
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                tab === item.id
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.label}
              <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums">
                {item.count}
              </span>
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="grid gap-4 xl:grid-cols-2" aria-busy="true">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="h-52 animate-pulse rounded-xl border bg-muted/40"
              />
            ))}
          </div>
        ) : visibleLocations.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-14 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <TypeIcon type="STORE" />
            </div>
            <p className="mt-4 font-medium">
              {query
                ? "No locations match your search"
                : tab === "active"
                  ? "No active locations yet"
                  : "No archived locations"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {query
                ? "Try a different name or location code."
                : tab === "active"
                  ? "Add your first store, warehouse or branch to start tracking stock."
                  : "Locations you archive will appear here and can be reactivated."}
            </p>
            {!query && tab === "active" && (
              <button
                type="button"
                onClick={handleOpenCreateForm}
                className={`${primaryButton} mt-5`}
              >
                Add location
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {visibleLocations.map((location) => (
              <LocationCard
                key={location.id}
                location={location}
                isCurrent={location.id === activeLocationId}
                isSubmitting={isSubmitting}
                onEdit={handleEditLocation}
                onArchive={(l) => setConfirm({ kind: "archive", location: l })}
                onReactivate={handleReactivate}
                onSetDefault={(l) =>
                  setConfirm({ kind: "default", location: l })
                }
              />
            ))}
          </div>
        )}
      </section>

      {/* PURCHASE HISTORY */}
      <section className="space-y-3" aria-labelledby="purchases-heading">
        <div>
          <h2 id="purchases-heading" className="text-lg font-semibold">
            Purchase history
          </h2>
          <p className="text-sm text-muted-foreground">
            Prices, payment status and invoices for additional locations.
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full min-w-[850px] text-sm">
            <thead className="border-b bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Location</th>
                <th className="px-4 py-3 font-medium">One-time price</th>
                <th className="px-4 py-3 font-medium">Monthly price</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Invoice</th>
                <th className="px-4 py-3 font-medium">Created</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {purchases.map((purchase) => (
                <tr key={purchase.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <p className="font-medium">{purchase.name}</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {purchase.locationCode}
                    </p>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                    {formatPrice(purchase.oneTimePrice, purchase.currency)}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                    {formatPrice(purchase.monthlyPrice, purchase.currency)}
                  </td>

                  <td className="px-4 py-3">
                    <StatusLabel status={purchase.status} />
                  </td>

                  <td className="px-4 py-3">
                    {purchase.invoice ? (
                      <div className="space-y-1">
                        <p className="font-mono text-xs font-medium">
                          {purchase.invoice.invoice_number}
                        </p>
                        <StatusLabel status={purchase.invoice.status} />
                      </div>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                    {formatDate(purchase.createdAt)}
                  </td>
                </tr>
              ))}

              {purchases.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-muted-foreground"
                  >
                    No purchases yet. Paid locations will be listed here.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ADD / EDIT DIALOG */}
      {showForm && (
        <Modal
          title={
            editingLocationId ? "Edit location" : "Add inventory location"
          }
          description={
            editingLocationId
              ? "Update the details below. The location code cannot be changed."
              : "Additional locations may require payment before they become active. Prices come from your platform pricing."
          }
          onClose={handleCloseForm}
        >
          <form onSubmit={handleSaveLocation} className="space-y-5 p-5 sm:p-6">
            {formError && <Banner tone="error">{formError}</Banner>}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="locationCode"
                  className="text-sm font-medium"
                >
                  Location code
                </label>

                {editingLocationId ? (
                  <div className="rounded-md border bg-muted/40 px-3 py-2 font-mono text-sm text-muted-foreground">
                    {locationCode}
                  </div>
                ) : (
                  <input
                    id="locationCode"
                    value={locationCode}
                    onChange={(event) => setLocationCode(event.target.value)}
                    maxLength={50}
                    required
                    autoFocus
                    placeholder="e.g. STORE-002"
                    className={`${inputClass} font-mono`}
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="locationName" className="text-sm font-medium">
                  Location name
                </label>
                <input
                  id="locationName"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={150}
                  required
                  autoFocus={!!editingLocationId}
                  placeholder="e.g. Negombo Branch"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="locationType" className="text-sm font-medium">
                  Location type
                </label>
                <select
                  id="locationType"
                  value={locationType}
                  onChange={(event) =>
                    setLocationType(event.target.value as LocationType)
                  }
                  className={inputClass}
                >
                  {LOCATION_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="locationDescription"
                  className="text-sm font-medium"
                >
                  Description{" "}
                  <span className="font-normal text-muted-foreground">
                    (optional)
                  </span>
                </label>
                <textarea
                  id="locationDescription"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={1000}
                  rows={3}
                  placeholder="What is this location used for?"
                  className={`${inputClass} resize-none`}
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 hover:bg-muted/40">
              <input
                type="checkbox"
                checked={allowNegativeStock}
                onChange={(event) =>
                  setAllowNegativeStock(event.target.checked)
                }
                className="mt-0.5 size-4 rounded border accent-primary"
              />
              <span className="text-sm">
                <span className="font-medium">Allow negative stock</span>
                <span className="mt-0.5 block text-muted-foreground">
                  Let sales go through even when recorded stock at this
                  location reaches zero.
                </span>
              </span>
            </label>

            <div className="flex flex-col-reverse gap-2 border-t pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={handleCloseForm}
                disabled={isSubmitting}
                className={secondaryButton}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className={primaryButton}
              >
                {isSubmitting
                  ? "Saving..."
                  : editingLocationId
                    ? "Save changes"
                    : "Create location"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* CONFIRM DIALOG */}
      {confirm && (
        <Modal
          title={
            confirm.kind === "archive"
              ? `Archive "${confirm.location.name}"?`
              : `Make "${confirm.location.name}" the shop default?`
          }
          description={
            confirm.kind === "archive"
              ? "Users working at this location will be switched to an available location. You can reactivate it later."
              : "This changes the shop-wide default, not just your current working location."
          }
          onClose={() => !isSubmitting && setConfirm(null)}
        >
          <div className="flex flex-col-reverse gap-2 p-5 sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              onClick={() => setConfirm(null)}
              disabled={isSubmitting}
              className={secondaryButton}
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => void runConfirmedAction()}
              disabled={isSubmitting}
              className={
                confirm.kind === "archive"
                  ? "inline-flex items-center justify-center rounded-md bg-destructive px-4 py-2 text-sm font-medium text-white hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2 disabled:opacity-50"
                  : primaryButton
              }
            >
              {isSubmitting
                ? "Working..."
                : confirm.kind === "archive"
                  ? "Archive location"
                  : "Make default"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}