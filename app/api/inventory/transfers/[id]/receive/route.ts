
import { NextRequest, NextResponse } from "next/server";

import {
  completeStockTransfer,
} from "@/lib/services/stock-transfer.service";

import { validateCsrfRequest } from "@/lib/services/csrf.service";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

import {
  errorResponse,
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";

import { isValidUuid } from "@/lib/utils/helper-functions";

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

    await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_TRANSFERS_RECEIVE);

    if (!isValidUuid(id)) {
      return errorResponse(
        "Invalid stock transfer ID.",
        "INVALID_TRANSFER_ID",
        400,
      );
    }

    const data = await completeStockTransfer(id);

    return NextResponse.json(
      {
        success: true,
        message: "Stock transfer received successfully.",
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
