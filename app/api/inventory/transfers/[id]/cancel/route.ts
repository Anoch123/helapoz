
import { NextRequest, NextResponse } from "next/server";

import {
  cancelStockTransfer,
} from "@/lib/services/stock-transfer.service";

import { validateCsrfRequest } from "@/lib/services/csrf.service";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

import {
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(
  request: NextRequest,
  { params }: RouteContext,
) {
  try {
    const csrfError = await validateCsrfRequest(request);

    if (csrfError) return csrfError;

    const { id } = await params;

    await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_TRANSFERS_CANCEL);

    const data = await cancelStockTransfer(id);

    return NextResponse.json(
      {
        success: true,
        message: "Stock transfer cancelled successfully.",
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
