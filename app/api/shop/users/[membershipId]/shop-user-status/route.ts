
import { NextRequest, NextResponse } from "next/server";

import {
  requireShopContext,
} from "@/lib/services/require-shop-context.service";

import {
  updateShopUserStatus,
} from "@/lib/services/shop-user.service";

import { validateCsrfRequest } from "@/lib/services/csrf.service";
import { isValidUuid } from "@/lib/utils/helper-functions";
import { errorResponse, handleRouteError, NO_STORE_HEADERS } from "@/lib/utils/api-error-handler";
import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

type RouteContext = {
  params: Promise<{
    membershipId: string;
  }>;
};

/**
 * PATCH /api/shop/users/[membershipId]
 *
 * Updates a Shop User's membership status.
 */
export async function PATCH(
  request: NextRequest,
  { params }: RouteContext,
) {
  try {
    await requireShopPermission(HELAPOZ_PERMISSIONS.STAFF_STATUS_MANAGE);
    const csrfError = validateCsrfRequest(request);

    if (csrfError) {
      csrfError.headers.set(
        "Cache-Control",
        "no-store, no-cache, must-revalidate",
      );
      csrfError.headers.set("Pragma", "no-cache");

      return csrfError;
    }

    // Require authenticated shop context
    const context = await requireShopContext();

    const { membershipId } = await params;

    // Validate membership ID
    if (!isValidUuid(membershipId)) {
      return errorResponse(
        "Invalid staff membership ID.",
        "INVALID_MEMBERSHIP_ID",
        400,
      );
    }

    // Parse request body
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return errorResponse(
        "Invalid request body.",
        "INVALID_REQUEST_BODY",
        400,
      );
    }

    if (
      typeof body !== "object" ||
      body === null ||
      !("status" in body)
    ) {
      return errorResponse(
        "Staff status is required.",
        "STATUS_REQUIRED",
        400,
      );
    }

    const status = body.status;

    if (status !== "ACTIVE" && status !== "SUSPENDED") {
      return errorResponse(
        "Invalid staff status. Allowed values are ACTIVE and SUSPENDED.",
        "INVALID_STATUS",
        400,
      );
    }

    // Update staff membership status
    const updatedStaff = await updateShopUserStatus(
      context.shopId,
      membershipId,
      status,
    );

    return NextResponse.json(
      {
        success: true,
        message: "Staff status updated successfully.",
        data: updatedStaff,
      },
      {
        status: 200,
        headers: NO_STORE_HEADERS,
      },
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
