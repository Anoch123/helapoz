
"use client";

import { useCallback, useEffect, useState } from "react";

import type {
  CatalogueMeasurementUnit,
} from "@/lib/types/helper.type";

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code?: string;
    message: string;
  };
}

interface MeasurementUnitListData {
  units: CatalogueMeasurementUnit[];
}

function getApiErrorMessage<T>(
  result: ApiResponse<T>,
  fallback: string,
) {
  return (
    result.error?.message ??
    result.message ??
    fallback
  );
}

export function useMeasurementUnits() {
  const [units, setUnits] = useState<CatalogueMeasurementUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  const fetchUnits = useCallback(
    async (signal: AbortSignal) => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(
          "/api/catalogue/measurement-units",
          {
            method: "GET",
            cache: "no-store",
            signal,
          },
        );

        const result: ApiResponse<MeasurementUnitListData> =
          await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            getApiErrorMessage(
              result,
              "Unable to load measurement units.",
            ),
          );
        }

        setUnits(result.data.units);
      } catch (err) {
        if (signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load measurement units.",
        );
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    const controller = new AbortController();

    void fetchUnits(controller.signal);

    return () => controller.abort();
  }, [fetchUnits, refreshKey]);

  return {
    units,
    loading,
    error,
    refresh,
  };
}
