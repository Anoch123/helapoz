
import { NextResponse } from "next/server";

import {
  requireShopContext,
} from "@/lib/services/require-shop-context.service";

import { getActivePermissions } from "@/lib/services/permission.service";
import { handleRouteError } from "@/lib/utils/api-error-handler";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
};

export async function GET() {
  try {
    const context = await requireShopContext();

    if (context.membership.role !== "SHOP_ADMIN") {
      return NextResponse.json(
        {
          success: false,
          message: "You are not authorized to manage permissions.",
          code: "FORBIDDEN",
        },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const permissions = await getActivePermissions();

    return NextResponse.json(
      {
        success: true,
        data: permissions,
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
