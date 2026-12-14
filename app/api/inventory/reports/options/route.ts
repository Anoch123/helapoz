
import { NextResponse } from "next/server";

import {
  getInventoryReportOptions,
  InventoryReportError,
} from "@/lib/services/inventory-reports.service";

import { ShopContextError } from "@/lib/services/require-shop-context.service";
import { handleRouteError, NO_STORE_HEADERS } from "@/lib/utils/api-error-handler";
import { ShopPermissionError } from "@/lib/services/require-shop-permission.service";


export async function GET() {
  try {
    const data = await getInventoryReportOptions();

    return NextResponse.json(
      {
        success: true,
        data,
      },
      {
        headers: NO_STORE_HEADERS,
      },
    );
  } catch (error) {
    if (
      error instanceof InventoryReportError ||
      error instanceof ShopPermissionError ||
      error instanceof ShopContextError
    ) {
      return handleRouteError(error);
    }

    console.error("Inventory report options API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load inventory report options.",
        code: "INVENTORY_REPORT_OPTIONS_FAILED",
      },
      {
        status: 500,
        headers: NO_STORE_HEADERS,
      },
    );
  }
}
