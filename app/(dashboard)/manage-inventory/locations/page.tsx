"use client";

import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  SlidersHorizontal,
  Store,
  Warehouse,
  GitBranch,
  Package,
} from "lucide-react";

import { useCurrentUser } from "@/hooks/use-current-user";
import { useInventoryLocationManagement } from "@/hooks/use-inventory-location-management";

import type {
  CreateInventoryLocationInput,
  LocationType,
  ManagedInventoryLocation,
  UpdateInventoryLocationInput,
} from "@/lib/types/helper.type";

import { InventoryLocationBanner } from "@/components/widgets/inventory-management/inventory-locations/inventory-location-banner";
import { InventoryLocationCard } from "@/components/widgets/inventory-management/inventory-locations/inventory-location-card";
import { InventoryLocationStatus } from "@/components/widgets/inventory-management/inventory-locations/inventory-location-status";

import { InventoryLocationFormDialog } from "@/components/models/inventory-location-form-dialog";
import { InventoryLocationConfirmDialog } from "@/components/models/inventory-location-confirm-dialog";

import {
  formatDate,
  formatPrice,
  typeLabel,
} from "@/lib/utils/helper-functions";

import {
  IconSVG,
  PageContainer,
  PageHeader,
  TypeIcon,
} from "@/components/widgets/layouts/page-kit";

import { Can } from "@/components/widgets/auth/access-control";
import { PageSkeleton } from "@/components/widgets/layouts/page-skeleton";

const INVENTORY_LOCATIONS_PERMISSIONS = {
  VIEW: "inventory.locations.view",
  ADD: "inventory.locations.create",
  PURCHASE_HISTORY: "inventory.locations.view.purchase.history",
  UPDATE: "inventory.locations.update",
  MAKE_SHOP_DEFAULT: "inventory.locations.make.default.shop",
  UPDATE_STATUS: "inventory.locations.status",
} as const;

type Tab = "active" | "archived";

type ConfirmState = {
  kind: "archive" | "default";
  location: ManagedInventoryLocation;
} | null;

export default function InventoryLocationsPage() {
  const currentUser = useCurrentUser();

  // The currently selected working location from the POS top bar.
  const activeLocation = currentUser.activeInventoryLocation ?? null;
  const activeLocationId = activeLocation?.id ?? "";

  const {
    locations,
    purchases,
    isLoading,
    isSubmitting,
    error,
    handleSubmit: submitLocation,
    archiveLocation,
    reactivateLocation,
    setDefaultLocation,
  } = useInventoryLocationManagement();

  /* ------------------------------------------------------------------------ */
  /* Form state                                                               */
  /* ------------------------------------------------------------------------ */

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

  /* ------------------------------------------------------------------------ */
  /* Page state                                                               */
  /* ------------------------------------------------------------------------ */

  const [tab, setTab] = useState<Tab>("active");
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  /* ------------------------------------------------------------------------ */
  /* Derived data                                                             */
  /* ------------------------------------------------------------------------ */

  const activeLocations = useMemo(
    () => locations.filter((location) => location.status === "ACTIVE"),
    [locations],
  );

  const archivedLocations = useMemo(
    () => locations.filter((location) => location.status === "ARCHIVED"),
    [locations],
  );

  const selectedDetails =
    locations.find((location) => location.id === activeLocationId) ?? null;

  const visibleLocations =
    tab === "active" ? activeLocations : archivedLocations;

  const tabs: { id: Tab; label: string; count: number }[] = [
    {
      id: "active",
      label: "Active",
      count: activeLocations.length,
    },
    {
      id: "archived",
      label: "Archived",
      count: archivedLocations.length,
    },
  ];

  /* ------------------------------------------------------------------------ */
  /* Form handlers                                                            */
  /* ------------------------------------------------------------------------ */

  function resetForm() {
    setEditingLocationId(null);
    setLocationCode("");
    setName("");
    setDescription("");
    setLocationType("STORE");
    setAllowNegativeStock(false);
    setFormError(null);
  }

  function openCreateForm() {
    resetForm();
    setSuccessMessage(null);
    setShowForm(true);
  }

  function closeForm() {
    if (isSubmitting) return;

    setShowForm(false);
    resetForm();
  }

  function openEditForm(location: ManagedInventoryLocation) {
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

    if (isSubmitting) return;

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

    const input: CreateInventoryLocationInput | UpdateInventoryLocationInput =
      editingLocationId
        ? {
            name: trimmedName,
            description: trimmedDescription || null,
            locationType,
            allowNegativeStock,
          }
        : {
            locationCode: locationCode.trim(),
            name: trimmedName,
            description: trimmedDescription || null,
            locationType,
            allowNegativeStock,
          };

    const succeeded = await submitLocation(event, editingLocationId, input);

    if (!succeeded) {
      setFormError(
        error ?? "Unable to save inventory location. Please try again.",
      );
      return;
    }

    setSuccessMessage(
      editingLocationId
        ? "Inventory location updated successfully."
        : "Inventory location created successfully. If payment is required, the location will become active after payment confirmation.",
    );

    setShowForm(false);
    resetForm();
  }

  /* ------------------------------------------------------------------------ */
  /* Location action handlers                                                 */
  /* ------------------------------------------------------------------------ */

  async function runConfirmedAction() {
    if (!confirm || isSubmitting) return;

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
      // The management hook exposes operation errors.
    } finally {
      setConfirm(null);
    }
  }

  async function handleReactivate(location: ManagedInventoryLocation) {
    if (isSubmitting) return;

    setSuccessMessage(null);

    try {
      await reactivateLocation(location.id);

      setSuccessMessage("Inventory location reactivated successfully.");
    } catch {
      // The management hook exposes operation errors.
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Header action                                                            */
  /* ------------------------------------------------------------------------ */

  const addButton = (
    <Can permissions={INVENTORY_LOCATIONS_PERMISSIONS.ADD}>
      <button
        type="button"
        onClick={openCreateForm}
        disabled={isSubmitting}
        className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <IconSVG>
          <path d="M12 5v14M5 12h14" />
        </IconSVG>
        Add location
      </button>
    </Can>
  );

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <PageContainer>
      <PageHeader
        icon={SlidersHorizontal}
        title="Inventory locations"
        description="Manage the stores, warehouses and branches where your shop keeps stock."
        actions={addButton}
      />

      {/* MESSAGES */}
      {(error || successMessage || (formError && !showForm)) && (
        <div className="space-y-3">
          {error && (
            <InventoryLocationBanner tone="error">
              {error}
            </InventoryLocationBanner>
          )}

          {formError && !showForm && (
            <InventoryLocationBanner
              tone="error"
              onDismiss={() => setFormError(null)}
            >
              {formError}
            </InventoryLocationBanner>
          )}

          {successMessage && (
            <InventoryLocationBanner
              tone="success"
              onDismiss={() => setSuccessMessage(null)}
            >
              {successMessage}
            </InventoryLocationBanner>
          )}
        </div>
      )}

      {/* CURRENTLY SELECTED LOCATION */}
      {activeLocation ? (
        <section
          aria-label="Your selected location"
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-green-500 p-6 text-white shadow-lg ring-1 ring-emerald-400/40 md:p-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-white/10 blur-sm"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 right-40 size-60 rounded-full bg-white/[0.06]"
          />

          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-start gap-5">
              <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 shadow-inner ring-1 ring-white/25 backdrop-blur-md md:size-20">
                <TypeIcon type={selectedDetails?.locationType ?? "STORE"} />
              </div>

              <div className="min-w-0">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium ring-1 ring-white/25">
                  <span className="size-2 rounded-full bg-lime-200" />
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
                    <span className="rounded-md bg-white/20 px-2 py-0.5 text-xs font-medium">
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
                <div className="rounded-xl bg-white/12 p-3 ring-1 ring-white/20">
                  <dt className="text-xs text-white/75">Type</dt>
                  <dd className="mt-1 font-semibold">
                    {typeLabel(selectedDetails.locationType)}
                  </dd>
                </div>

                <div className="rounded-xl bg-white/12 p-3 ring-1 ring-white/20">
                  <dt className="text-xs text-white/75">Negative stock</dt>
                  <dd className="mt-1 font-semibold">
                    {selectedDetails.allowNegativeStock
                      ? "Allowed"
                      : "Not allowed"}
                  </dd>
                </div>

                <div className="rounded-xl bg-white/12 p-3 ring-1 ring-white/20">
                  <dt className="text-xs text-white/75">Created</dt>
                  <dd className="mt-1 font-semibold">
                    {formatDate(selectedDetails.createdAt)}
                  </dd>
                </div>
              </dl>
            )}
          </div>
        </section>
      ) : (
        <section className="flex items-start gap-4 rounded-2xl border border-dashed border-destructive/40 bg-destructive/5 p-6">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <IconSVG>
              <path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11Z" />
              <circle cx="12" cy="10" r="2.5" />
            </IconSVG>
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
        <div>
          <h2 id="locations-heading" className="text-lg font-semibold">
            Locations
          </h2>

          <p className="text-sm text-muted-foreground">
            Archived locations are left out of stock operations.
          </p>
        </div>

        {/* ACTIVE / ARCHIVED TABS */}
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
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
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

        {/* LOCATION LIST */}
        {isLoading ? (
          <PageSkeleton />
        ) : visibleLocations.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-14 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Store className="size-6" />
            </div>

            <p className="mt-4 font-medium">
              {tab === "active"
                ? "No active locations yet"
                : "No archived locations"}
            </p>

            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {tab === "active"
                ? "Add your first store, warehouse or branch to start tracking stock."
                : "Locations you archive will appear here and can be reactivated."}
            </p>

            {tab === "active" && <div className="mt-5">{addButton}</div>}
          </div>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {visibleLocations.map((location) => (
              <InventoryLocationCard
                key={location.id}
                location={location}
                isCurrent={location.id === activeLocationId}
                isSubmitting={isSubmitting}
                onEdit={openEditForm}
                onArchive={(item) =>
                  setConfirm({
                    kind: "archive",
                    location: item,
                  })
                }
                onReactivate={handleReactivate}
                onSetDefault={(item) =>
                  setConfirm({
                    kind: "default",
                    location: item,
                  })
                }
              />
            ))}
          </div>
        )}
      </section>

      {/* PURCHASE HISTORY */}
      <Can permissions={INVENTORY_LOCATIONS_PERMISSIONS.PURCHASE_HISTORY}>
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
                      <InventoryLocationStatus status={purchase.status} />
                    </td>

                    <td className="px-4 py-3">
                      {purchase.invoice ? (
                        <div className="space-y-1">
                          <p className="font-mono text-xs font-medium">
                            {purchase.invoice.invoice_number}
                          </p>

                          <InventoryLocationStatus
                            status={purchase.invoice.status}
                          />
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
      </Can>

      {/* ADD / EDIT LOCATION DIALOG */}
      <Can permissions={INVENTORY_LOCATIONS_PERMISSIONS.ADD}>
        <InventoryLocationFormDialog
          open={showForm}
          editing={!!editingLocationId}
          locationCode={locationCode}
          name={name}
          description={description}
          locationType={locationType}
          allowNegativeStock={allowNegativeStock}
          isSubmitting={isSubmitting}
          error={formError}
          onLocationCodeChange={setLocationCode}
          onNameChange={setName}
          onDescriptionChange={setDescription}
          onLocationTypeChange={setLocationType}
          onAllowNegativeStockChange={setAllowNegativeStock}
          onSubmit={(event) => void handleSaveLocation(event)}
          onClose={closeForm}
        />
      </Can>

      {/* ARCHIVE / SET DEFAULT CONFIRMATION */}
      <Can permissions={INVENTORY_LOCATIONS_PERMISSIONS.UPDATE_STATUS}>
        <InventoryLocationConfirmDialog
          kind={confirm?.kind ?? null}
          location={confirm?.location ?? null}
          isSubmitting={isSubmitting}
          onConfirm={() => void runConfirmedAction()}
          onClose={() => !isSubmitting && setConfirm(null)}
        />
      </Can>
    </PageContainer>
  );
}
