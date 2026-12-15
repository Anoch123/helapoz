
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ApiResponse, CreateInventoryLocationInput, InventoryLocationPurchase, LocationSubmitResult, ManagedInventoryLocation, ManagementData, UpdateInventoryLocationInput } from "@/lib/types/helper.type";

async function parseResponse<T>(response: Response): Promise<T> {
  let result: ApiResponse<T>;

  try {
    result = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error("Unable to process the server response.");
  }

  if (!response.ok || !result.success || result.data === undefined) {
    throw new Error(
      result.message ||
        result.error?.message ||
        "Unable to complete the inventory location operation.",
    );
  }

  return result.data;
}

export function useInventoryLocationManagement() {
  const [locations, setLocations] = useState<ManagedInventoryLocation[]>([]);
  const [purchases, setPurchases] = useState<InventoryLocationPurchase[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submittingRef = useRef(false);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/inventory/locations/manage", {
        method: "GET",
        cache: "no-store",
      });

      const data = await parseResponse<ManagementData>(response);

      setLocations(data.locations);
      setPurchases(data.purchases);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load inventory locations.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const runSubmitting = useCallback(
    async <T,>(operation: () => Promise<T>): Promise<T> => {
      if (submittingRef.current) {
        throw new Error("Another inventory location operation is in progress.");
      }

      submittingRef.current = true;
      setIsSubmitting(true);
      setError(null);

      try {
        return await operation();
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to complete the inventory location operation.",
        );
        throw err;
      } finally {
        submittingRef.current = false;
        setIsSubmitting(false);
      }
    },
    [],
  );

  const createLocation = useCallback(
    (input: CreateInventoryLocationInput) =>
      runSubmitting(async () => {
        const response = await fetch("/api/inventory/locations/manage", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });

        const data = await parseResponse<{
          purchase: Record<string, unknown>;
        }>(response);

        await refresh();
        return data.purchase;
      }),
    [refresh, runSubmitting],
  );

  const updateLocation = useCallback(
    (locationId: string, input: UpdateInventoryLocationInput) =>
      runSubmitting(async () => {
        const response = await fetch(
          `/api/inventory/locations/${encodeURIComponent(locationId)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(input),
          },
        );

        const data =
          await parseResponse<ManagedInventoryLocation>(response);

        await refresh();
        return data;
      }),
    [refresh, runSubmitting],
  );

  const handleSubmit = useCallback(
    async (
      event: FormEvent<HTMLFormElement>,
      locationId: string | null,
      input: CreateInventoryLocationInput | UpdateInventoryLocationInput,
    ): Promise<LocationSubmitResult> => {
      event.preventDefault();

      if (submittingRef.current) return { success: false };

      try {
        if (locationId) {
          await updateLocation(
            locationId,
            input as UpdateInventoryLocationInput,
          );
          return { success: true };
        }

        const purchase = await createLocation(
          input as CreateInventoryLocationInput,
        );

        return { success: true, purchase };
      } catch {
        return { success: false };
      }
    },
    [createLocation, updateLocation],
  );

  const performLocationAction = useCallback(
    (
      locationId: string,
      action: "archive" | "reactivate" | "default",
    ) =>
      runSubmitting(async () => {
        const response = await fetch(
          `/api/inventory/locations/${encodeURIComponent(locationId)}/${action}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({}),
          },
        );

        const data = await parseResponse<unknown>(response);
        await refresh();
        return data;
      }),
    [refresh, runSubmitting],
  );

  const archiveLocation = useCallback(
    (id: string) => performLocationAction(id, "archive"),
    [performLocationAction],
  );

  const reactivateLocation = useCallback(
    (id: string) => performLocationAction(id, "reactivate"),
    [performLocationAction],
  );

  const setDefaultLocation = useCallback(
    (id: string) => performLocationAction(id, "default"),
    [performLocationAction],
  );

  const clearError = useCallback(() => setError(null), []);

  return {
    locations,
    purchases,
    isLoading,
    isSubmitting,
    error,
    refresh,
    createLocation,
    updateLocation,
    handleSubmit,
    archiveLocation,
    reactivateLocation,
    setDefaultLocation,
    clearError,
  };
}
