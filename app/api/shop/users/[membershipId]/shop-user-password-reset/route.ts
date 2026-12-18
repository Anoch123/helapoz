// app/api/shop/users/[membershipId]/password/route.ts
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isIP } from "node:net";

import { createAdminClient } from "@/lib/supabase/admin";

import {
  requireShopContext,
} from "@/lib/services/require-shop-context.service";

import { validateCsrfRequest } from "@/lib/services/csrf.service";
import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import { checkPasswordResetRateLimit } from "@/lib/services/login-rate-limit.service";
import { errorResponse, handleRouteError, NO_STORE_HEADERS } from "@/lib/utils/api-error-handler";
import { isValidUuid } from "@/lib/utils/helper-functions";

// Keep this >= the minimum set in Supabase (Auth -> Providers -> Email).
const resetPasswordSchema = z.object({
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password must be 72 characters or fewer."),
});

type RouteContext = {
  params: Promise<{
    membershipId: string;
  }>;
};

function getClientIp(request: NextRequest): string | null {
  const ip = request.headers
    .get("x-vercel-forwarded-for")
    ?.trim();

  if (!ip || isIP(ip) === 0) {
    return null;
  }

  return ip;
}

// POST: Set a new password for a Shop User in the caller's shop.
export async function POST(request: NextRequest, { params }: RouteContext) {
  await requireShopPermission(HELAPOZ_PERMISSIONS.STAFF_PASSWORD_RESET);
  const csrfError = validateCsrfRequest(request);

  if (csrfError) {
    csrfError.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    csrfError.headers.set("Pragma", "no-cache");
    return csrfError;
  }

  try {
    const context = await requireShopContext();

    const { membershipId } = await params;

    if (!isValidUuid(membershipId)) {
      return errorResponse(
        "Invalid membership ID.",
        "INVALID_MEMBERSHIP_ID",
        400
      );
    }

    // 1. Apply rate limit before processing the reset.
    const rateLimit = await checkPasswordResetRateLimit({
      membershipId,
      ipAddress: getClientIp(request),
    });

    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: "Too many password reset attempts. Please try again later.",
        },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            "Retry-After": String(Math.max(1, rateLimit.retryAfterSeconds)),
          },
        },
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return errorResponse(
        "Invalid JSON request body.",
        "INVALID_REQUEST_BODY",
        400
      );
    }

    const validation = resetPasswordSchema.safeParse(body);

    if (!validation.success) {
      return errorResponse(
        validation.error.issues[0]?.message ?? "Invalid password.",
        "VALIDATION_ERROR",
        400
      );
    }

    const admin = createAdminClient();

    // Verify the target membership belongs to this shop and is a Shop User
    // (so an admin can't reset another admin or the owner through this route).
    const { data: targetMembership, error: membershipError } = await admin
      .from("shop_memberships")
      .select("id, user_id, role, status")
      .eq("id", membershipId)
      .eq("shop_id", context.shopId)
      .maybeSingle();

    if (membershipError) {
      return errorResponse(
        "Unable to verify Shop User membership.",
        "MEMBERSHIP_LOOKUP_FAILED",
        503
      );
    }

    if (
      !targetMembership ||
      targetMembership.role !== "SHOP_USER" ||
      !["ACTIVE", "SUSPENDED"].includes(targetMembership.status)
    ) {
      return errorResponse(
        "Shop User membership not found.",
        "SHOP_USER_NOT_FOUND",
        404
      );
    }

    const { error: updateError } = await admin.auth.admin.updateUserById(
      targetMembership.user_id,
      { password: validation.data.password }
    );

    if (updateError) {
      console.error("Shop user password update failed.");

      return errorResponse(
        updateError.message || "Unable to reset the password.",
        "PASSWORD_RESET_FAILED",
        updateError.status && updateError.status < 500
          ? updateError.status
          : 500
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Password reset successfully.",
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    return handleRouteError(error);
  }
}