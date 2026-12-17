
import { NextRequest, NextResponse } from "next/server";

import {
  getStockAdjustment,
} from "@/lib/services/inventory-adjustment.service";

import {
  requireShopPermission,
} from "@/lib/services/require-shop-permission.service";

import {
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";

type RouteContext = {
  params: Promise<{
    adjustmentId: string;
  }>;
};

export async function GET(
  _request: NextRequest,
  { params }: RouteContext,
) {
  try {
    await requireShopPermission("inventory.adjustments.view");

    const { adjustmentId } = await params;

    const data = await getStockAdjustment(adjustmentId);

    return NextResponse.json(
      {
        success: true,
        data,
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
