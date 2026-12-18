
"use client";

import { PAGE_SIZE } from "@/lib/constants/helper-constants";
import {
  ApiResponse,
  MovementFilters,
  Pagination,
  ReportFilters,
  ReportOptions,
  StockBalanceRow,
  StockMovementRow,
} from "@/lib/types/helper.type";
import { getErrorMessage } from "@/lib/utils/helper-functions";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

const EMPTY_OPTIONS: ReportOptions = {
  locations: [],
  movementTypes: [],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidPagination(value: unknown): value is Pagination {
  if (!isRecord(value)) return false;

  return (
    Number.isInteger(value.total) &&
    Number(value.total) >= 0 &&
    Number.isInteger(value.limit) &&
    Number(value.limit) > 0 &&
    Number.isInteger(value.offset) &&
    Number(value.offset) >= 0
  );
}

async function fetchReport<T>(
  url: string,
  signal: AbortSignal,
): Promise<T> {
  const response = await fetch(url, {
    method: "GET",
    cache: "no-store",
    signal,
    headers: { Accept: "application/json" },
  });

  let result: ApiResponse<T>;

  try {
    result = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok || !result.success || result.data == null) {
    throw new Error(result.message || "Unable to retrieve inventory report.");
  }

  return result.data;
}

function buildQuery(filters: Record<string, string | number>) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== "" && value !== undefined && value !== null) {
      params.set(key, String(value));
    }
  });

  return params.toString();
}

function isAbortError(error: unknown) {
  return error instanceof Error && error.name === "AbortError";
}

export function useInventoryReports() {
  const [options, setOptions] = useState<ReportOptions>(EMPTY_OPTIONS);

  const [balances, setBalances] = useState<StockBalanceRow[]>([]);
  const [balancePagination, setBalancePagination] = useState<Pagination>({
    total: 0,
    limit: PAGE_SIZE,
    offset: 0,
  });

  const [movements, setMovements] = useState<StockMovementRow[]>([]);
  const [movementPagination, setMovementPagination] = useState<Pagination>({
    total: 0,
    limit: PAGE_SIZE,
    offset: 0,
  });

  const [balanceFilters, setBalanceFilters] = useState<ReportFilters>({
    locationId: "",
    search: "",
    page: 1,
  });

  const [movementFilters, setMovementFilters] = useState<MovementFilters>({
    locationId: "",
    search: "",
    page: 1,
    movementType: "",
    variantId: "",
    fromDate: "",
    toDate: "",
  });

  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingBalances, setLoadingBalances] = useState(true);
  const [loadingMovements, setLoadingMovements] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);

  const initialRequestsFinished = useRef({
    options: false,
    balances: false,
    movements: false,
  });

  const optionsController = useRef<AbortController | null>(null);
  const balanceController = useRef<AbortController | null>(null);
  const movementController = useRef<AbortController | null>(null);

  const optionsRequestId = useRef(0);
  const balanceRequestId = useRef(0);
  const movementRequestId = useRef(0);

  const finishInitialRequest = useCallback(
    (key: keyof typeof initialRequestsFinished.current) => {
      initialRequestsFinished.current[key] = true;

      const finished = initialRequestsFinished.current;

      if (finished.options && finished.balances && finished.movements) {
        setInitialLoading(false);
      }
    },
    [],
  );

  const loadOptions = useCallback(async (): Promise<boolean> => {
    const requestId = ++optionsRequestId.current;

    optionsController.current?.abort();

    const controller = new AbortController();
    optionsController.current = controller;

    try {
      const result = await fetchReport<ReportOptions>(
        "/api/inventory/reports/options",
        controller.signal,
      );

      if (
        !Array.isArray(result.locations) ||
        !Array.isArray(result.movementTypes)
      ) {
        throw new Error("Invalid report options received.");
      }

      if (requestId !== optionsRequestId.current) return true;

      setOptions(result);
      return true;
    } catch (error) {
      if (isAbortError(error)) return false;

      if (requestId === optionsRequestId.current) {
        toast.error(getErrorMessage(error, "Unable to load report options."));
      }

      return false;
    } finally {
      if (requestId === optionsRequestId.current) {
        setLoadingOptions(false);
        optionsController.current = null;
        finishInitialRequest("options");
      }
    }
  }, [finishInitialRequest]);

  const loadBalances = useCallback(async (): Promise<boolean> => {
    const requestId = ++balanceRequestId.current;

    balanceController.current?.abort();

    const controller = new AbortController();
    balanceController.current = controller;

    setLoadingBalances(true);

    try {
      const query = buildQuery({
        locationId: balanceFilters.locationId,
        search: balanceFilters.search.trim(),
        limit: PAGE_SIZE,
        offset: (balanceFilters.page - 1) * PAGE_SIZE,
      });

      const result = await fetchReport<{
        balances: StockBalanceRow[];
        total: number;
        limit: number;
        offset: number;
      }>(
        `/api/inventory/reports/balances?${query}`,
        controller.signal,
      );

      if (!Array.isArray(result.balances) || !isValidPagination(result)) {
        throw new Error("Invalid stock balance report received.");
      }

      if (requestId !== balanceRequestId.current) return true;

      setBalances(result.balances);
      setBalancePagination({
        total: result.total,
        limit: result.limit,
        offset: result.offset,
      });

      return true;
    } catch (error) {
      if (isAbortError(error)) return false;

      if (requestId === balanceRequestId.current) {
        toast.error(getErrorMessage(error, "Unable to load stock balances."));
      }

      return false;
    } finally {
      if (requestId === balanceRequestId.current) {
        setLoadingBalances(false);
        balanceController.current = null;
        finishInitialRequest("balances");
      }
    }
  }, [balanceFilters, finishInitialRequest]);

  const loadMovements = useCallback(async (): Promise<boolean> => {
    const requestId = ++movementRequestId.current;

    movementController.current?.abort();

    const controller = new AbortController();
    movementController.current = controller;

    setLoadingMovements(true);

    try {
      const query = buildQuery({
        locationId: movementFilters.locationId,
        search: movementFilters.search.trim(),
        movementType: movementFilters.movementType,
        variantId: movementFilters.variantId,
        fromDate: movementFilters.fromDate,
        toDate: movementFilters.toDate,
        limit: PAGE_SIZE,
        offset: (movementFilters.page - 1) * PAGE_SIZE,
      });

      const result = await fetchReport<{
        movements: StockMovementRow[];
        total: number;
        limit: number;
        offset: number;
      }>(
        `/api/inventory/reports/movements?${query}`,
        controller.signal,
      );

      if (!Array.isArray(result.movements) || !isValidPagination(result)) {
        throw new Error("Invalid stock movement report received.");
      }

      if (requestId !== movementRequestId.current) return true;

      setMovements(result.movements);
      setMovementPagination({
        total: result.total,
        limit: result.limit,
        offset: result.offset,
      });

      return true;
    } catch (error) {
      if (isAbortError(error)) return false;

      if (requestId === movementRequestId.current) {
        toast.error(getErrorMessage(error, "Unable to load stock movements."));
      }

      return false;
    } finally {
      if (requestId === movementRequestId.current) {
        setLoadingMovements(false);
        movementController.current = null;
        finishInitialRequest("movements");
      }
    }
  }, [movementFilters, finishInitialRequest]);

  useEffect(() => {
    void loadOptions();
  }, [loadOptions]);

  useEffect(() => {
    void loadBalances();
  }, [loadBalances]);

  useEffect(() => {
    void loadMovements();
  }, [loadMovements]);

  useEffect(() => {
    return () => {
      optionsRequestId.current += 1;
      balanceRequestId.current += 1;
      movementRequestId.current += 1;

      optionsController.current?.abort();
      balanceController.current?.abort();
      movementController.current?.abort();
    };
  }, []);

  const updateBalanceFilters = useCallback(
    (updates: Partial<ReportFilters>) => {
      setBalanceFilters((current) => ({
        ...current,
        ...updates,
        page: updates.page ?? 1,
      }));
    },
    [],
  );

  const updateMovementFilters = useCallback(
    (updates: Partial<MovementFilters>) => {
      setMovementFilters((current) => ({
        ...current,
        ...updates,
        page: updates.page ?? 1,
      }));
    },
    [],
  );

  const refreshAll = useCallback(async (): Promise<boolean> => {
    const results = await Promise.all([
      loadOptions(),
      loadBalances(),
      loadMovements(),
    ]);

    const success = results.every(Boolean);

    if (success) toast.success("Inventory reports refreshed.");

    return success;
  }, [loadOptions, loadBalances, loadMovements]);

  return {
    options,

    balances,
    balancePagination,
    balanceFilters,
    updateBalanceFilters,
    loadBalances,
    loadingBalances,

    movements,
    movementPagination,
    movementFilters,
    updateMovementFilters,
    loadMovements,
    loadingMovements,

    loadingOptions,
    loadOptions,
    refreshAll,

    initialLoading,
  };
}
