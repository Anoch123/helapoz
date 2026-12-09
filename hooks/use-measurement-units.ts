
"use client";

import { useCallback, useEffect, useState } from "react";

import type { CatalogueMeasurementUnit } from "@/lib/types/helper.type";

type MeasurementUnitsResponse = {
  success: boolean;
  data?: CatalogueMeasurementUnit[];
  message?: string;
};

export function useMeasurementUnits() {
  const [units, setUnits] = useState<CatalogueMeasurementUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUnits = useCallback(async () => {
    setLoading(true);
    setError(null);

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
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load measurement units.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchUnits();
  }, [fetchUnits]);

  return {
    units,
    loading,
    error,
    refetch: fetchUnits,
  };
}
