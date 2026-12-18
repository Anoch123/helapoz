
import { NextRequest, NextResponse } from "next/server";

import {
    removeStockTransferItem,
  updateStockTransferItem,
} from "@/lib/services/stock-transfer.service";

import { validateCsrfRequest } from "@/lib/services/csrf.service";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

import {
  errorResponse,
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";

type RouteContext = {
  params: Promise<{
    id: string;
    itemId: string;
  }>;
};

export async function PATCH(
  request: NextRequest,
  { params }: RouteContext,
) {
  try {
    const csrfError = await validateCsrfRequest(request);

    if (csrfError) return csrfError;

    await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_TRANSFERS_ITEMS_UPDATE);

    const { id, itemId } = await params;

    let body: {
      quantity?: string | number;
    };

    try {
      body = await request.json();
    } catch {
      return errorResponse(
        "Invalid request body.",
        "INVALID_REQUEST_BODY",
        400,
      );
    }

    if (body.quantity === undefined) {
      return errorResponse(
        "Transfer quantity is required.",
        "TRANSFER_QUANTITY_REQUIRED",
        400,
      );
    }

    const data = await updateStockTransferItem(
      id,
      itemId,
      {
        quantity: body.quantity,
      },
    );

    return NextResponse.json(
      {
        success: true,
        message: "Transfer item quantity updated successfully.",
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

export async function DELETE(
  request: NextRequest,
  { params }: RouteContext,
) {
  try {
    const csrfError = await validateCsrfRequest(request);

    if (csrfError) return csrfError;

    await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_TRANSFERS_ITEMS_UPDATE);

    const { id, itemId } = await params;

    const data = await removeStockTransferItem(
      id,
      itemId,
    );

    return NextResponse.json(
      {
        success: true,
        message: "Transfer item removed successfully.",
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
