
"use client";

import { useCallback, useEffect, useState } from "react";

import type { CatalogueMeasurementUnit, MeasurementUnitsResponse } from "@/lib/types/helper.type";
import { toast } from "sonner";

export function useMeasurementUnits() {
const [units, setUnits] = useState<CatalogueMeasurementUnit[]>([]);
const [loading, setLoading] = useState(true);
const [error, setError] = useState<string | null>(null);

const fetchUnits = useCallback(async () => {
  try {
      const response = await fetch(
        "/api/catalogue/measurement-units",
        {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        },
      );

      const result =
        (await response.json()) as MeasurementUnitsResponse;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ?? "Unable to load measurement units.",
        );
      }

      setUnits(result.data ?? []);
      setError(null);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to load measurement units.";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchUnits();
  }, [fetchUnits]);

  return {
    units,
    loading,
    error,
    refetch: fetchUnits,
  };
}
