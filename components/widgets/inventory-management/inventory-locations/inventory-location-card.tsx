import { ManagedInventoryLocation } from "@/lib/types/helper.type";
import {
  InventoryLocationPill,
  InventoryLocationStatus,
} from "./inventory-location-status";
import { formatDate, typeLabel } from "@/lib/utils/helper-functions";
import { TypeIcon } from "../../layouts/page-kit";
import { Can } from "../../auth/access-control";

const INVENTORY_LOCATIONS_PERMISSIONS = {
  VIEW: "inventory.locations.view",
  ADD: "inventory.locations.create",
  PURCHASE_HISTORY: "inventory.locations.view.purchase.history",
  UPDATE: "inventory.locations.update",
  MAKE_SHOP_DEFAULT: "inventory.locations.make.default.shop",
  UPDATE_STATUS: "inventory.locations.status",
} as const;

export function InventoryLocationCard({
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
        <span className="absolute inset-y-0 left-0 w-1.5 bg-emerald-500" />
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
              <InventoryLocationPill tone="blue">
                Selected
              </InventoryLocationPill>
            )}
            {location.isDefault && (
              <InventoryLocationPill tone="primary">
                Shop default
              </InventoryLocationPill>
            )}
          </div>
          <p className="mt-0.5 font-mono text-xs text-muted-foreground">
            {location.locationCode}
          </p>
        </div>

        <InventoryLocationStatus status={location.status} />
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
        <Can permissions={INVENTORY_LOCATIONS_PERMISSIONS.UPDATE}>
          {isActive && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onEdit(location)}
              className="inline-flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              Edit
            </button>
          )}
        </Can>

        <Can permissions={INVENTORY_LOCATIONS_PERMISSIONS.MAKE_SHOP_DEFAULT}>
          {isActive && !location.isDefault && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onSetDefault(location)}
              className="inline-flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              Make shop default
            </button>
          )}
        </Can>

        <Can permissions={INVENTORY_LOCATIONS_PERMISSIONS.UPDATE_STATUS}>
          {isActive && !location.isDefault && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onArchive(location)}
              className="ml-auto rounded-md px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50"
            >
              Archive
            </button>
          )}
        </Can>
        <Can permissions={INVENTORY_LOCATIONS_PERMISSIONS.UPDATE_STATUS}>
          {!isActive && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onReactivate(location)}
              className="inline-flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reactivate
            </button>
          )}
        </Can>
      </div>
    </article>
  );
}
