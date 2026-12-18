import { NextRequest, NextResponse } from "next/server";

import { validateCsrfRequest } from "@/lib/services/csrf.service";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

import {
  errorResponse,
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";
import { addStockAdjustmentItem } from "@/lib/services/inventory-adjustment.service";

type RouteContext = {
  params: Promise<{
    adjustmentId: string;
  }>;
};

export async function POST(request: NextRequest, { params }: RouteContext) {
  try {
    const csrfError = await validateCsrfRequest(request);

    if (csrfError) return csrfError;

    await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_ADJUSTMENTS_MANAGE);

    const { adjustmentId } = await params;

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return errorResponse("Invalid JSON request body.", "INVALID_JSON", 400);
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return errorResponse("Invalid request body.", "VALIDATION_ERROR", 400);
    }

    const input = body as Record<string, unknown>;

    const { variantId, quantityDelta, notes } = input;

    if (
      typeof variantId !== "string" ||
      (typeof quantityDelta !== "string" && typeof quantityDelta !== "number")
    ) {
      return errorResponse(
        "Variant and quantity difference are required.",
        "VALIDATION_ERROR",
        400,
      );
    }

    if (notes !== undefined && notes !== null && typeof notes !== "string") {
      return errorResponse("Invalid notes.", "VALIDATION_ERROR", 400);
    }

    const result = await addStockAdjustmentItem(adjustmentId, {
      variantId,
      quantityDelta,
      notes: notes as string | null | undefined,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Adjustment item added successfully.",
        data: result,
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
