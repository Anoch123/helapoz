
import { NextRequest, NextResponse } from "next/server";

import {
  requireShopContext,
} from "@/lib/services/require-shop-context.service";

import {
  getShopUserByMembershipId,
} from "@/lib/services/shop-user.service";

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
 * GET /api/shop/users/[membershipId]
 *
 * Retrieves one Shop User belonging to the authenticated shop.
 */
export async function GET(
  _request: NextRequest,
  { params }: RouteContext,
) {
  try {
    await requireShopPermission(HELAPOZ_PERMISSIONS.STAFF_VIEW);
    const context = await requireShopContext();

    const { membershipId } = await params;

    if (!isValidUuid(membershipId)) {
      return errorResponse(
        "Invalid staff membership ID.",
        "INVALID_MEMBERSHIP_ID",
        400,
      );
    }

    const staff = await getShopUserByMembershipId(
      context.shopId,
      membershipId,
    );

    return NextResponse.json(
      {
        success: true,
        data: staff,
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