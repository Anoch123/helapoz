
"use client";

import type { ReactNode } from "react";

import { Store } from "lucide-react";

import { InventoryLocationCard } from "./inventory-location-card";

import type { ManagedInventoryLocation } from "@/lib/types/helper.type";
import { PageSkeleton } from "../../layouts/page-skeleton";

type LocationTab = "active" | "archived";

interface InventoryLocationListProps {
  tab: LocationTab;
  locations: ManagedInventoryLocation[];
  isLoading: boolean;
  activeLocationId: string;
  isSubmitting: boolean;
  addAction?: ReactNode;

  onEdit: (location: ManagedInventoryLocation) => void;
  onArchive: (location: ManagedInventoryLocation) => void;
  onReactivate: (location: ManagedInventoryLocation) => void;
  onSetDefault: (location: ManagedInventoryLocation) => void;
}

export function InventoryLocationList({
  tab,
  locations,
  isLoading,
  activeLocationId,
  isSubmitting,
  addAction,
  onEdit,
  onArchive,
  onReactivate,
  onSetDefault,
}: InventoryLocationListProps) {
  if (isLoading) {
    return <PageSkeleton />;
  }

  if (locations.length === 0) {
    const isArchivedTab = tab === "archived";

    return (
      <div className="rounded-xl border border-dashed bg-card px-6 py-12 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <Store className="h-6 w-6 text-muted-foreground" />
        </div>

        <h3 className="mt-4 text-base font-semibold">
          {isArchivedTab
            ? "No archived locations"
            : "No active locations"}
        </h3>

        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          {isArchivedTab
            ? "Locations that you archive will appear here."
            : "Create an inventory location to start managing stock separately across your business."}
        </p>

        {!isArchivedTab && addAction && (
          <div className="mt-5 flex justify-center">{addAction}</div>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      {locations.map((location) => (
        <InventoryLocationCard
          key={location.id}
          location={location}
          isCurrent={location.id === activeLocationId}
          isSubmitting={isSubmitting}
          onEdit={onEdit}
          onArchive={onArchive}
          onReactivate={onReactivate}
          onSetDefault={onSetDefault}
        />
      ))}
    </div>
  );
}
