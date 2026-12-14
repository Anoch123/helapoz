
"use client";

import { useState } from "react";
import { MapPin, ChevronDown, Loader2 } from "lucide-react";

import {
  useCurrentUser,
  useUpdateCurrentUser,
} from "@/hooks/use-current-user";

import { useInventoryLocations } from "@/hooks/use-inventory-locations";

export default function InventoryLocationSelector() {
  const user = useCurrentUser();
  const updateUser = useUpdateCurrentUser();

  const {
    locations,
    loading,
    error,
    updateActiveLocation,
  } = useInventoryLocations();

  const [isSaving, setIsSaving] = useState(false);
  const [changeError, setChangeError] = useState<string | null>(null);

  const activeLocation = user.activeInventoryLocation;

  async function handleLocationChange(locationId: string) {
    if (!locationId || locationId === activeLocation?.id || isSaving) {
      return;
    }

    try {
      setIsSaving(true);
      setChangeError(null);

      const selectedLocation = await updateActiveLocation(locationId);

      updateUser({
        ...user,
        activeInventoryLocation: selectedLocation,
      });
    } catch (err) {
      setChangeError(
        err instanceof Error
          ? err.message
          : "Unable to change inventory location."
      );
    } finally {
      setIsSaving(false);
    }
  }

  const displayError = changeError ?? error;

  return (
    <div className="relative flex items-center gap-2">
      <MapPin className="h-4 w-4 shrink-0 text-primary" />

      <div className="relative">
        <select
          aria-label="Active inventory location"
          value={activeLocation?.id ?? ""}
          onChange={(event) => {
            void handleLocationChange(event.target.value);
          }}
          disabled={loading || isSaving || locations.length === 0}
          className="max-w-[190px] cursor-pointer appearance-none rounded-lg border border-border bg-background py-2 pl-3 pr-9 text-sm font-medium text-foreground outline-none transition hover:bg-muted focus:ring-2 focus:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {!activeLocation && (
            <option value="">No location selected</option>
          )}

          {locations.map((location) => (
            <option key={location.id} value={location.id}>
              {location.name} ({location.locationCode})
            </option>
          ))}
        </select>

        <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
          {loading || isSaving ? (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </div>

      {displayError && (
        <span
          role="alert"
          title={displayError}
          className="max-w-[180px] truncate text-xs text-destructive"
        >
          {displayError}
        </span>
      )}
    </div>
  );
}
