
"use client";

import { ApiResponse, RemoveShopUserResult, ShopUserDetails } from "@/lib/types/helper.type";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

export function useShopUser(membershipId: string) {
  const [user, setUser] = useState<ShopUserDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRemoving, setIsRemoving] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);

  const loadUser = useCallback(async (signal: AbortSignal) => {
    try {
      const response = await fetch(
        `/api/shop/users/${membershipId}`,
        {
          method: "GET",
          cache: "no-store",
          signal,
        },
      );

      const result =
        (await response.json()) as ApiResponse<ShopUserDetails>;

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.message ?? "Unable to load staff details.",
        );
      }

      setUser(result.data);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load staff details.",
      );
    } finally {
      if (!signal.aborted) {
        setIsLoading(false);
      }
    }
  }, [membershipId]);

  useEffect(() => {
    const controller = new AbortController();

    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadUser(controller.signal);

    return () => controller.abort();
  }, [loadUser]);

  const removeUser = useCallback(async () => {
    setIsRemoving(true);

    try {
      const response = await fetch(
        `/api/shop/users/${membershipId}/shop-user-delete`,
        {
          method: "DELETE",
          credentials: "same-origin",
        },
      );

      const result =
        (await response.json()) as ApiResponse<RemoveShopUserResult>;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ?? "Unable to remove this staff member.",
        );
      }

      toast.success("Staff member removed successfully.");

      return result.data ?? null;
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to remove staff member.",
      );

      return null;
    } finally {
      setIsRemoving(false);
    }
  }, [membershipId]);

  const updateStatus = useCallback(
    async (status: "ACTIVE" | "SUSPENDED") => {
      setIsUpdatingStatus(true);

      try {
        const response = await fetch(
          `/api/shop/users/${membershipId}/shop-user-status`,
          {
            method: "PATCH",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ status }),
          },
        );

        const result =
          (await response.json()) as ApiResponse<ShopUserDetails>;

        if (!response.ok || !result.success) {
          toast.error(
            result.message ?? "Unable to update staff status.",
          );
          throw new Error(
            result.message ?? "Unable to update staff status.",
          );
        }

        if (result.data) {
          setUser(result.data);
        }

        toast.success("Staff status updated successfully to " + status + ".");

        return true;
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Unable to update staff status.",
        );

        return false;
      } finally {
        setIsUpdatingStatus(false);
      }
    },
    [membershipId],
  );

  const resetPassword = useCallback(
    async (password: string) => {
      setIsResettingPassword(true);

      try {
        const response = await fetch(
          `/api/shop/users/${membershipId}/shop-user-password-reset`,
          {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password }),
          },
        );

        const result = (await response.json()) as ApiResponse<null>;

        if (!response.ok || !result.success) {
          throw new Error(result.message ?? "Unable to reset password.");
        }

        toast.success("Password reset successfully.");

        return true;
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Unable to reset password.",
        );
        return false;
      } finally {
        setIsResettingPassword(false);
      }
    },
    [membershipId],
  );

  return {
    user,
    isLoading,
    isRemoving,
    isUpdatingStatus,
    isResettingPassword,
    removeUser,
    updateStatus,
    resetPassword,
  };
}
