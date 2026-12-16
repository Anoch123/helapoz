"use client";

import { useMemo } from "react";
import { SlidersHorizontal } from "lucide-react";

import { useCurrentUser } from "@/hooks/use-current-user";
import { useInventoryLocationManagement } from "@/hooks/use-inventory-location-management";

import type {
  CreateInventoryLocationInput,
  UpdateInventoryLocationInput,
} from "@/lib/types/helper.type";

import { InventoryLocationCurrent } from "@/components/widgets/inventory-management/inventory-locations/inventory-location-current";
import { InventoryLocationTabs } from "@/components/widgets/inventory-management/inventory-locations/inventory-location-tabs";
import { InventoryLocationList } from "@/components/widgets/inventory-management/inventory-locations/inventory-location-list";
import { InventoryLocationPurchaseHistory } from "@/components/widgets/inventory-management/inventory-locations/inventory-location-purchase-history";

import { InventoryLocationFormDialog } from "@/components/models/inventory-location-form-dialog";
import { InventoryLocationConfirmDialog } from "@/components/models/inventory-location-confirm-dialog";

import {
  PageContainer,
  PageHeader,
} from "@/components/widgets/layouts/page-kit";

import { Can } from "@/components/widgets/auth/access-control";

const INVENTORY_LOCATIONS_PERMISSIONS = {
  ADD: "inventory.locations.create",
  PURCHASE_HISTORY: "inventory.locations.view.purchase.history",
  UPDATE: "inventory.locations.update",
  UPDATE_STATUS: "inventory.locations.status",
} as const;

export default function StockLocationsManagmentPage() {
  const currentUser = useCurrentUser();

  const activeLocation = currentUser.activeInventoryLocation ?? null;
  const activeLocationId = activeLocation?.id ?? "";

  const {
    locations,
    purchases,
    isLoading,
    isSubmitting,

    // Form state
    showForm,
    editingLocationId,
    locationCode,
    name,
    description,
    locationType,
    allowNegativeStock,

    // Page state
    tab,
    tabs,
    visibleLocations,
    confirm,

    // Form actions
    setLocationCode,
    setName,
    setDescription,
    setLocationType,
    setAllowNegativeStock,
    openCreateForm,
    openEditForm,
    closeForm,
    handleSubmit,

    // Location actions
    requestArchive,
    requestSetDefault,
    closeConfirmation,
    runConfirmedAction,
    handleReactivate,
    setTab
  } = useInventoryLocationManagement();

  const selectedDetails = useMemo(
    () =>
      locations.find((location) => location.id === activeLocationId) ?? null,
    [locations, activeLocationId],
  );

  const createInput: CreateInventoryLocationInput = {
    locationCode: locationCode.trim(),
    name: name.trim(),
    description: description.trim() || null,
    locationType,
    allowNegativeStock,
  };

  const updateInput: UpdateInventoryLocationInput = {
    name: name.trim(),
    description: description.trim() || null,
    locationType,
    allowNegativeStock,
  };

  const addButton = (
    <Can permissions={INVENTORY_LOCATIONS_PERMISSIONS.ADD}>
      <button
        type="button"
        onClick={openCreateForm}
        disabled={isSubmitting}
        className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-4"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
        Add location
      </button>
    </Can>
  );

  return (
    <PageContainer>
      <PageHeader
        icon={SlidersHorizontal}
        title="Inventory locations"
        description="Manage the stores, warehouses and branches where your shop keeps stock."
        actions={addButton}
      />

      <InventoryLocationCurrent
        activeLocation={activeLocation}
        selectedDetails={selectedDetails}
      />

      <section className="space-y-4" aria-labelledby="locations-heading">
        <div>
          <h2 id="locations-heading" className="text-lg font-semibold">
            Locations
          </h2>

          <p className="text-sm text-muted-foreground">
            Archived locations are left out of stock operations.
          </p>
        </div>

        <InventoryLocationTabs
          tab={tab}
          tabs={tabs}
          onTabChange={setTab}
        />

        <InventoryLocationList
          tab={tab}
          locations={visibleLocations}
          isLoading={isLoading}
          activeLocationId={activeLocationId}
          isSubmitting={isSubmitting}
          addAction={addButton}
          onEdit={openEditForm}
          onArchive={requestArchive}
          onReactivate={handleReactivate}
          onSetDefault={requestSetDefault}
        />
      </section>

      <Can permissions={INVENTORY_LOCATIONS_PERMISSIONS.PURCHASE_HISTORY}>
        <InventoryLocationPurchaseHistory purchases={purchases} />
      </Can>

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
          onLocationCodeChange={setLocationCode}
          onNameChange={setName}
          onDescriptionChange={setDescription}
          onLocationTypeChange={setLocationType}
          onAllowNegativeStockChange={setAllowNegativeStock}
          onSubmit={(event) =>
            void handleSubmit(
              event,
              editingLocationId ? updateInput : createInput,
            )
          }
          onClose={closeForm}
        />
      </Can>

      <Can permissions={INVENTORY_LOCATIONS_PERMISSIONS.UPDATE_STATUS}>
        <InventoryLocationConfirmDialog
          kind={confirm?.kind ?? null}
          location={confirm?.location ?? null}
          isSubmitting={isSubmitting}
          onConfirm={() => void runConfirmedAction()}
          onClose={closeConfirmation}
        />
      </Can>
    </PageContainer>
  );
}
