
"use client";

import { useCallback, useEffect, useState } from "react";

import type { ApiResponse, InventoryLocation, InventoryLocationListData, InventoryLocationResponseData } from "@/lib/types/helper.type";
import { toast } from "sonner";

export function useInventoryLocations() {
  const [locations, setLocations] = useState<InventoryLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  const fetchLocations = useCallback(async (signal: AbortSignal) => {
    try {
      const response = await fetch("/api/inventory/locations", {
        method: "GET",
        cache: "no-store",
        signal,
      });

      const result: ApiResponse<InventoryLocationListData> =
        await response.json();

      if (signal.aborted) return;

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.message ??
            result.error?.message ??
            "Unable to load inventory locations."
        );
      }

      setLocations(result.data.locations);
    } catch (err) {
      if (signal.aborted) return;

      const message =
        err instanceof Error
          ? err.message
          : "Unable to load inventory locations.";

      setError(message);
      toast.error(message);
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchLocations(controller.signal);

    return () => controller.abort();
  }, [fetchLocations, refreshKey]);

  const updateActiveLocation = useCallback(
    async (locationId: string) => {
      const response = await fetch("/api/inventory/locations", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ locationId }),
      });

      const result: ApiResponse<InventoryLocationResponseData> =
        await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.message ??
            result.error?.message ??
            "Unable to change inventory location."
        );
      }

      toast.success("Inventory location updated successfully.");

      return result.data.location;
    },
    []
  );

  return {
    locations,
    loading,
    error,
    refresh,
    updateActiveLocation,
  };
}
