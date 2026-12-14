
"use client";

import { useCallback, useRef, useState } from "react";

type SessionStatus =
  | "IDLE"
  | "CHECKING"
  | "VALID"
  | "UNAUTHENTICATED"
  | "ACCESS_RESTRICTED"
  | "ERROR";

type SessionResponse = {
  success: boolean;
  message?: string;
  code?: string;
};

type VerificationResult = {
  status: Exclude<SessionStatus, "IDLE" | "CHECKING">;
  code: string | null;
  message: string | null;
};

export function useShopSession() {
  const [status, setStatus] = useState<SessionStatus>("IDLE");
  const [message, setMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  const checkingRef = useRef(false);

  const verifySession = useCallback(async (): Promise<VerificationResult | null> => {
    // Prevent overlapping verification requests.
    if (checkingRef.current) {
      return null;
    }

    checkingRef.current = true;
    setStatus("CHECKING");
    setMessage(null);
    setErrorCode(null);

    try {
      const response = await fetch("/api/auth/session", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });

      const result: SessionResponse = await response.json();

      if (response.ok && result.success) {
        setStatus("VALID");

        return {
          status: "VALID",
          code: null,
          message: null,
        };
      }

      const code = result.code ?? null;
      const errorMessage =
        result.message ?? "Unable to verify your shop access.";

      setErrorCode(code);
      setMessage(errorMessage);

      if (response.status === 401) {
        setStatus("UNAUTHENTICATED");

        return {
          status: "UNAUTHENTICATED",
          code,
          message: errorMessage,
        };
      }

      if (response.status === 403) {
        setStatus("ACCESS_RESTRICTED");

        return {
          status: "ACCESS_RESTRICTED",
          code,
          message: errorMessage,
        };
      }

      setStatus("ERROR");

      return {
        status: "ERROR",
        code,
        message: errorMessage,
      };
    } catch {
      const errorMessage =
        "Unable to verify your shop session. Check your connection.";

      setStatus("ERROR");
      setMessage(errorMessage);

      return {
        status: "ERROR",
        code: null,
        message: errorMessage,
      };
    } finally {
      checkingRef.current = false;
    }
  }, []);

  return {
    status,
    message,
    errorCode,
    verifySession,
    isChecking: status === "CHECKING",
    isValid: status === "VALID",
  };
}
