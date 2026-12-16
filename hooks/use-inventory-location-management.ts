
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { toast } from "sonner";

import type {
  ApiResponse,
  CreateInventoryLocationInput,
  InventoryLocationPurchase,
  LocationSubmitResult,
  LocationType,
  ManagedInventoryLocation,
  ManagementData,
  UpdateInventoryLocationInput,
} from "@/lib/types/helper.type";

type Tab = "active" | "archived";

type ConfirmState = {
  kind: "archive" | "default";
  location: ManagedInventoryLocation;
} | null;

type LocationFormInput =
  | CreateInventoryLocationInput
  | UpdateInventoryLocationInput;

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
  /* ---------------------------------------------------------------------- */
  /* Data state                                                             */
  /* ---------------------------------------------------------------------- */

  const [locations, setLocations] = useState<ManagedInventoryLocation[]>([]);
  const [purchases, setPurchases] = useState<InventoryLocationPurchase[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submittingRef = useRef(false);

  /* ---------------------------------------------------------------------- */
  /* Form state                                                             */
  /* ---------------------------------------------------------------------- */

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

  /* ---------------------------------------------------------------------- */
  /* Page state                                                             */
  /* ---------------------------------------------------------------------- */

  const [tab, setTab] = useState<Tab>("active");
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  /* ---------------------------------------------------------------------- */
  /* Derived data                                                           */
  /* ---------------------------------------------------------------------- */

  const activeLocations = useMemo(
    () => locations.filter((location) => location.status === "ACTIVE"),
    [locations],
  );

  const archivedLocations = useMemo(
    () => locations.filter((location) => location.status === "ARCHIVED"),
    [locations],
  );

  const visibleLocations = useMemo(
    () => (tab === "active" ? activeLocations : archivedLocations),
    [tab, activeLocations, archivedLocations],
  );

  const tabs = useMemo(
    () => [
      {
        id: "active" as const,
        label: "Active",
        count: activeLocations.length,
      },
      {
        id: "archived" as const,
        label: "Archived",
        count: archivedLocations.length,
      },
    ],
    [activeLocations.length, archivedLocations.length],
  );

  /* ---------------------------------------------------------------------- */
  /* Fetch management data                                                  */
  /* ---------------------------------------------------------------------- */

  const refresh = useCallback(async () => {
    setIsLoading(true);

    try {
      const response = await fetch("/api/inventory/locations/manage", {
        method: "GET",
        cache: "no-store",
      });

      const data = await parseResponse<ManagementData>(response);

      setLocations(data.locations);
      setPurchases(data.purchases);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh().catch((error: unknown) => {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load inventory locations.",
      );
    });
  }, [refresh]);

  /* ---------------------------------------------------------------------- */
  /* Submission management                                                  */
  /* ---------------------------------------------------------------------- */

  const runSubmitting = useCallback(
    async <T,>(
      operation: () => Promise<T>,
      successMessage: string,
    ): Promise<T> => {
      if (submittingRef.current) {
        throw new Error(
          "Another inventory location operation is in progress.",
        );
      }

      submittingRef.current = true;
      setIsSubmitting(true);

      try {
        const result = await operation();

        toast.success(successMessage);

        return result;
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Unable to complete the inventory location operation.",
        );

        throw error;
      } finally {
        submittingRef.current = false;
        setIsSubmitting(false);
      }
    },
    [],
  );

  /* ---------------------------------------------------------------------- */
  /* Form management                                                        */
  /* ---------------------------------------------------------------------- */

  const resetForm = useCallback(() => {
    setEditingLocationId(null);
    setLocationCode("");
    setName("");
    setDescription("");
    setLocationType("STORE");
    setAllowNegativeStock(false);
    setFormError(null);
  }, []);

  const openCreateForm = useCallback(() => {
    if (submittingRef.current) return;

    resetForm();
    setShowForm(true);
  }, [resetForm]);

  const openEditForm = useCallback(
    (location: ManagedInventoryLocation) => {
      if (submittingRef.current || location.status !== "ACTIVE") return;

      setEditingLocationId(location.id);
      setLocationCode(location.locationCode);
      setName(location.name);
      setDescription(location.description ?? "");
      setLocationType(location.locationType);
      setAllowNegativeStock(location.allowNegativeStock);
      setFormError(null);
      setShowForm(true);
    },
    [],
  );

  const closeForm = useCallback(() => {
    if (submittingRef.current) return;

    setShowForm(false);
    resetForm();
  }, [resetForm]);

  /* ---------------------------------------------------------------------- */
  /* Create location                                                        */
  /* ---------------------------------------------------------------------- */

  const createLocation = useCallback(
    (input: CreateInventoryLocationInput) =>
      runSubmitting(
        async () => {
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
        },
        "Inventory location created successfully.",
      ),
    [refresh, runSubmitting],
  );

  /* ---------------------------------------------------------------------- */
  /* Update location                                                        */
  /* ---------------------------------------------------------------------- */

  const updateLocation = useCallback(
    (locationId: string, input: UpdateInventoryLocationInput) =>
      runSubmitting(
        async () => {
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

          const data =
            await parseResponse<ManagedInventoryLocation>(response);

          await refresh();

          return data;
        },
        "Inventory location updated successfully.",
      ),
    [refresh, runSubmitting],
  );

  /* ---------------------------------------------------------------------- */
  /* Form submission                                                        */
  /* ---------------------------------------------------------------------- */

  const handleSubmit = useCallback(
    async (
      event: FormEvent<HTMLFormElement>,
      input: LocationFormInput,
    ): Promise<LocationSubmitResult> => {
      event.preventDefault();

      if (submittingRef.current) {
        return { success: false };
      }

      setFormError(null);

      const trimmedName = name.trim();
      const trimmedCode = locationCode.trim();
      const trimmedDescription = description.trim();

      if (!trimmedName) {
        setFormError("Location name is required.");
        return { success: false };
      }

      if (!editingLocationId && !trimmedCode) {
        setFormError("Location code is required.");
        return { success: false };
      }

      try {
        if (editingLocationId) {
          await updateLocation(editingLocationId, {
            name: trimmedName,
            description: trimmedDescription || null,
            locationType,
            allowNegativeStock,
          });

          setShowForm(false);
          resetForm();

          return { success: true };
        }

        const purchase = await createLocation({
          ...input,
          locationCode: trimmedCode,
          name: trimmedName,
          description: trimmedDescription || null,
          locationType,
          allowNegativeStock,
        } as CreateInventoryLocationInput);

        setShowForm(false);
        resetForm();

        return {
          success: true,
          purchase,
        };
      } catch {
        // The operation error has already been displayed by runSubmitting.
        return { success: false };
      }
    },
    [
      name,
      locationCode,
      description,
      editingLocationId,
      locationType,
      allowNegativeStock,
      updateLocation,
      createLocation,
      resetForm,
    ],
  );

  /* ---------------------------------------------------------------------- */
  /* Location actions                                                       */
  /* ---------------------------------------------------------------------- */

  const performLocationAction = useCallback(
    (
      locationId: string,
      action: "archive" | "reactivate" | "default",
    ) =>
      runSubmitting(
        async () => {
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
        },
        action === "archive"
          ? "Inventory location archived successfully."
          : action === "reactivate"
            ? "Inventory location reactivated successfully."
            : "Shop default location updated successfully.",
      ),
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

  /* ---------------------------------------------------------------------- */
  /* Confirmation management                                                */
  /* ---------------------------------------------------------------------- */

  const requestArchive = useCallback((location: ManagedInventoryLocation) => {
    if (submittingRef.current) return;

    setConfirm({
      kind: "archive",
      location,
    });
  }, []);

  const requestSetDefault = useCallback(
    (location: ManagedInventoryLocation) => {
      if (submittingRef.current) return;

      setConfirm({
        kind: "default",
        location,
      });
    },
    [],
  );

  const closeConfirmation = useCallback(() => {
    if (submittingRef.current) return;

    setConfirm(null);
  }, []);

  const runConfirmedAction = useCallback(async () => {
    if (!confirm || submittingRef.current) return;

    const { kind, location } = confirm;

    try {
      if (kind === "archive") {
        await archiveLocation(location.id);
      } else {
        await setDefaultLocation(location.id);
      }
    } catch {
      // The operation error has already been displayed by runSubmitting.
    } finally {
      setConfirm(null);
    }
  }, [confirm, archiveLocation, setDefaultLocation]);

  const handleReactivate = useCallback(
    async (location: ManagedInventoryLocation) => {
      if (submittingRef.current) return;

      try {
        await reactivateLocation(location.id);
      } catch {
        // The operation error has already been displayed by runSubmitting.
      }
    },
    [reactivateLocation],
  );

  /* ---------------------------------------------------------------------- */
  /* Return                                                                 */
  /* ---------------------------------------------------------------------- */

  return {
    // Data
    locations,
    purchases,
    activeLocations,
    archivedLocations,
    visibleLocations,

    // Loading
    isLoading,
    isSubmitting,
    refresh,

    // Tabs
    tab,
    setTab,
    tabs,

    // Form state
    showForm,
    editingLocationId,
    locationCode,
    setLocationCode,
    name,
    setName,
    description,
    setDescription,
    locationType,
    setLocationType,
    allowNegativeStock,
    setAllowNegativeStock,
    formError,
    setFormError,

    // Form actions
    resetForm,
    openCreateForm,
    openEditForm,
    closeForm,
    handleSubmit,

    // Location actions
    createLocation,
    updateLocation,
    archiveLocation,
    reactivateLocation,
    setDefaultLocation,
    handleReactivate,

    // Confirmation
    confirm,
    requestArchive,
    requestSetDefault,
    closeConfirmation,
    runConfirmedAction,
  };
}
