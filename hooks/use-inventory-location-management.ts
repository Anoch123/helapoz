"use client";

import { useCallback, useEffect, useState } from "react";

export type ManagedInventoryLocation = {
  id: string;
  locationCode: string;
  name: string;
  description: string | null;
  locationType: "STORE" | "WAREHOUSE" | "BRANCH" | "OTHER";
  status: "ACTIVE" | "ARCHIVED";
  isDefault: boolean;
  allowNegativeStock: boolean;
  createdAt: string;
  updatedAt: string;
};

export type InventoryLocationPurchase = {
  id: string;
  locationId: string | null;
  invoiceId: string | null;
  locationCode: string;
  name: string;
  description: string | null;
  locationType: "STORE" | "WAREHOUSE" | "BRANCH" | "OTHER";
  allowNegativeStock: boolean;
  oneTimePrice: number | string;
  monthlyPrice: number | string;
  currency: string;
  status: string;
  purchasedAt: string | null;
  activatedAt: string | null;
  archivedAt: string | null;
  createdAt: string;
  invoice: {
    id: string;
    invoice_number: string;
    status: string;
    total: number | string;
    currency: string;
  } | null;
};

export type CreateInventoryLocationInput = {
  locationCode: string;
  name: string;
  description?: string | null;
  locationType?: "STORE" | "WAREHOUSE" | "BRANCH" | "OTHER";
  allowNegativeStock?: boolean;
};

export type UpdateInventoryLocationInput = {
  name: string;
  description?: string | null;
  locationType: "STORE" | "WAREHOUSE" | "BRANCH" | "OTHER";
  allowNegativeStock: boolean;
};

type ManagementData = {
  locations: ManagedInventoryLocation[];
  purchases: InventoryLocationPurchase[];
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    message?: string;
    code?: string;
  };
};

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
        (result as ApiResponse<T> & { message?: string }).message ||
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

  const createLocation = useCallback(
    async (input: CreateInventoryLocationInput) => {
      setIsSubmitting(true);
      setError(null);

      try {
        const response = await fetch("/api/inventory/locations/manage", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(input),
        });

        const data = await parseResponse<{
          purchase: Record<string, unknown>;
        }>(response);

        await refresh();

        return data.purchase;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to create inventory location.";

        setError(message);
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [refresh],
  );

  const performLocationAction = useCallback(
    async (
      locationId: string,
      action: "archive" | "reactivate" | "default",
    ) => {
      setIsSubmitting(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/inventory/locations/${encodeURIComponent(locationId)}/${action}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({}),
          },
        );

        const data = await parseResponse<unknown>(response);

        await refresh();

        return data;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to update inventory location.";

        setError(message);
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [refresh],
  );

  const updateLocation = useCallback(
    async (locationId: string, input: UpdateInventoryLocationInput) => {
      setIsSubmitting(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/inventory/locations/${encodeURIComponent(locationId)}`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(input),
          },
        );

        const data = await parseResponse<ManagedInventoryLocation>(response);

        await refresh();

        return data;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to update inventory location.";

        setError(message);
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [refresh],
  );

  const archiveLocation = useCallback(
    (locationId: string) => performLocationAction(locationId, "archive"),
    [performLocationAction],
  );

  const reactivateLocation = useCallback(
    (locationId: string) => performLocationAction(locationId, "reactivate"),
    [performLocationAction],
  );

  const setDefaultLocation = useCallback(
    (locationId: string) => performLocationAction(locationId, "default"),
    [performLocationAction],
  );

  return {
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
  };
}
