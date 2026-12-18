
import { NextRequest, NextResponse } from "next/server";

import {
  addStockTransferItem,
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

    await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_TRANSFERS_ADD_PRODUCT);

    let body: {
      variantId?: string;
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

    if (!body.variantId || body.quantity === undefined) {
      return errorResponse(
        "Product variant and quantity are required.",
        "TRANSFER_ITEM_FIELDS_REQUIRED",
        400,
      );
    }

    const data = await addStockTransferItem(id, {
      variantId: body.variantId,
      quantity: body.quantity,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Product added to stock transfer.",
        data,
      },
      {
        status: 201,
        headers: NO_STORE_HEADERS,
      },
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
