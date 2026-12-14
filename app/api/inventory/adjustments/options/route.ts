
import { NextResponse } from "next/server";

import {
  getStockAdjustmentOptions,
} from "@/lib/services/inventory-adjustment.service";

import {
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";

export async function GET() {
  try {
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
