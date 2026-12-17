
"use client";

import {
  ShopSeatSummary,
  ShopUser,
  ShopUserListResult,
} from "@/lib/types/helper.type";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

type ApiResponse<T = unknown> = {
  success: boolean;
  message?: string;
  data?: T;
};

type CreateStaffInput = {
  [key: string]: unknown;
};

const EMPTY_SEAT_SUMMARY: ShopSeatSummary = {
  availableSeats: 0,
  assignedSeats: 0,
  revokedSeats: 0,
  totalPurchasedSeats: 0,
};

export function useShopUsers(initialPage = 1, pageSize = 10) {
  const [users, setUsers] = useState<ShopUser[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(initialPage);

  const [seatSummary, setSeatSummary] =
    useState<ShopSeatSummary>(EMPTY_SEAT_SUMMARY);

  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadUsers = useCallback(
    async (signal: AbortSignal) => {
      setIsLoading(true);

      try {
        const response = await fetch(
          `/api/shop/users?page=${page}&pageSize=${pageSize}`,
          {
            method: "GET",
            cache: "no-store",
            signal,
          },
        );

        const result =
          (await response.json()) as ApiResponse<ShopUserListResult>;

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            result.message ?? "Unable to retrieve staff members.",
          );
        }

        setUsers(result.data.users);
        setTotal(result.data.total);
        setTotalPages(result.data.totalPages);
        setSeatSummary(result.data.seatSummary ?? EMPTY_SEAT_SUMMARY);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        toast.error(
          error instanceof Error
            ? error.message
            : "Something went wrong while loading staff.",
        );
      } finally {
        if (!signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [page, pageSize],
  );

  useEffect(() => {
    const controller = new AbortController();

    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadUsers(controller.signal).catch(() => {
      if (!controller.signal.aborted) {
        toast.error("Something went wrong while loading staff.");
      }
    });

    return () => controller.abort();
  }, [loadUsers, refreshKey]);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  const createStaff = useCallback(
    async (input: CreateStaffInput) => {
      setIsCreating(true);

      try {
        const response = await fetch("/api/shop/users", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "same-origin",
          body: JSON.stringify(input),
        });

        const result = (await response.json()) as ApiResponse;

        if (!response.ok || !result.success) {
          throw new Error(
            result.message ?? "Unable to create staff account.",
          );
        }

        toast.success(
          result.message ?? "Staff account created successfully.",
        );

        refresh();

        return result.data;
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Unable to create staff account.";

        toast.error(message);
        throw error;
      } finally {
        setIsCreating(false);
      }
    },
    [refresh],
  );

  return {
    users,
    total,
    page,
    pageSize,
    totalPages,
    seatSummary,
    isLoading,
    isCreating,
    setPage,
    refresh,
    createStaff,
  };
}
