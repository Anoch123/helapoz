
import { NextResponse } from "next/server";

import { getStockAdjustmentOptions } from "@/lib/services/inventory-adjustment.service";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";

import {
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";

export async function GET() {
  try {
    await requireShopPermission("inventory.adjustments.view");

    const data = await getStockAdjustmentOptions();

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
