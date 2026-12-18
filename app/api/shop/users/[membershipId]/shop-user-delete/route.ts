
import { NextRequest, NextResponse } from "next/server";

import {
  requireShopContext,
} from "@/lib/services/require-shop-context.service";

import {
  removeShopUser,
} from "@/lib/services/shop-user.service";

import { validateCsrfRequest } from "@/lib/services/csrf.service";
import { isValidUuid } from "@/lib/utils/helper-functions";
import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import { errorResponse, handleRouteError, NO_STORE_HEADERS } from "@/lib/utils/api-error-handler";

type RouteContext = {
  params: Promise<{
    membershipId: string;
  }>;
};

/**
 * DELETE /api/shop/users/[membershipId]
 *
 * Removes a Shop User and releases their purchased seat.
 * Does not delete the Supabase Auth account.
 */
export async function DELETE(
  request: NextRequest,
  { params }: RouteContext,
) {
  try {
    await requireShopPermission(HELAPOZ_PERMISSIONS.STAFF_REMOVE);
    const csrfError = validateCsrfRequest(request);

    if (csrfError) {
      csrfError.headers.set(
        "Cache-Control",
        "no-store, no-cache, must-revalidate",
      );
      csrfError.headers.set("Pragma", "no-cache");

      return csrfError;
    }

    const context = await requireShopContext();

    const { membershipId } = await params;

    if (!isValidUuid(membershipId)) {
      return errorResponse(
        "Invalid staff membership ID.",
        "INVALID_MEMBERSHIP_ID",
        400,
      );
    }

    const result = await removeShopUser(
      context.shopId,
      membershipId,
    );

    return NextResponse.json(
      {
        success: true,
        message: "Shop User removed successfully.",
        data: result,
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
