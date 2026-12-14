
"use client";

import { useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

import { useShopSession } from "@/hooks/use-shop-session";

const SESSION_CHECK_INTERVAL = 5 * 60 * 1000;

export default function ShopSessionMonitor() {
  const router = useRouter();
  const { verifySession } = useShopSession();

  const handledInvalidSession = useRef(false);
  const handledRestrictedAccess = useRef(false);

  const checkSession = useCallback(async () => {
    if (
      handledInvalidSession.current ||
      handledRestrictedAccess.current
    ) {
      return;
    }

    const result = await verifySession();

    if (!result) return;

    if (result.status === "UNAUTHENTICATED") {
      handledInvalidSession.current = true;
      router.replace("/");
      return;
    }

    if (result.status === "ACCESS_RESTRICTED") {
      handledRestrictedAccess.current = true;
      router.refresh();
    }
  }, [router, verifySession]);

  useEffect(() => {
    // Verify when the monitor first mounts.
    void checkSession();

    // Verify when the user returns to the browser tab.
    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void checkSession();
      }
    }

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    // Periodically verify while the POS is being used.
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void checkSession();
      }
    }, SESSION_CHECK_INTERVAL);

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );

      window.clearInterval(interval);
    };
  }, [checkSession]);

  return null;
}
