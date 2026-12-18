
import { NextRequest, NextResponse } from "next/server";

import {
    removeStockAdjustmentItem,
  updateStockAdjustmentItem,
} from "@/lib/services/inventory-adjustment.service";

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
    adjustmentId: string;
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

    await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_ADJUSTMENTS_MANAGE);

    const { adjustmentId, itemId } = await params;

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return errorResponse(
        "Invalid JSON request body.",
        "INVALID_JSON",
        400,
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return errorResponse(
        "Invalid request body.",
        "VALIDATION_ERROR",
        400,
      );
    }

    const input = body as Record<string, unknown>;

    const { quantityDelta, notes } = input;

    if (
      typeof quantityDelta !== "string" &&
      typeof quantityDelta !== "number"
    ) {
      return errorResponse(
        "Quantity difference is required.",
        "VALIDATION_ERROR",
        400,
      );
    }

    if (
      notes !== undefined &&
      notes !== null &&
      typeof notes !== "string"
    ) {
      return errorResponse(
        "Invalid notes.",
        "VALIDATION_ERROR",
        400,
      );
    }

    const result = await updateStockAdjustmentItem(
      adjustmentId,
      itemId,
      {
        quantityDelta,
        notes: notes as string | null | undefined,
      },
    );

    return NextResponse.json(
      {
        success: true,
        message: "Adjustment item updated successfully.",
        data: result,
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

    await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_ADJUSTMENTS_MANAGE);

    const { adjustmentId, itemId } = await params;

    const result = await removeStockAdjustmentItem(
      adjustmentId,
      itemId,
    );

    return NextResponse.json(
      {
        success: true,
        message: "Adjustment item removed successfully.",
        data: result,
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

