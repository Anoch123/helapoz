
import { NextRequest, NextResponse } from "next/server";

import {
  createOpeningStock,
  getOpeningStockOptions
} from "@/lib/services/opening-stock.service";

import { validateCsrfRequest } from "@/lib/services/csrf.service";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

import {
  errorResponse,
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";

// GET: Load opening stock options.
export async function GET() {
  try {
    const result = await getOpeningStockOptions();

    return NextResponse.json(
      {
        success: true,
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


// POST: Record opening stock for a product variant.
export async function POST(request: NextRequest) {
  try {
    const csrfError = validateCsrfRequest(request);

    if (csrfError) {
      csrfError.headers.set(
        "Cache-Control",
        NO_STORE_HEADERS["Cache-Control"],
      );
      csrfError.headers.set("Pragma", "no-cache");
      csrfError.headers.set("Expires", "0");

      return csrfError;
    }

    await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_OPENING_MANAGE);

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return errorResponse(
        "Invalid JSON request body.",
        "INVALID_REQUEST_BODY",
        400,
        NO_STORE_HEADERS,
      );
    }

    if (
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body)
    ) {
      return errorResponse(
        "A valid request body is required.",
        "VALIDATION_ERROR",
        400,
        NO_STORE_HEADERS,
      );
    }

    const payload = body as Record<string, unknown>;

    if (
      typeof payload.variantId !== "string" ||
      typeof payload.unitId !== "string" ||
      !["string", "number"].includes(typeof payload.quantity) ||
      typeof payload.idempotencyKey !== "string" ||
      (
        payload.notes !== undefined &&
        payload.notes !== null &&
        typeof payload.notes !== "string"
      )
    ) {
      return errorResponse(
        "Variant, unit, quantity and idempotency key are required.",
        "VALIDATION_ERROR",
        400,
        NO_STORE_HEADERS,
      );
    }

    const result = await createOpeningStock({
      variantId: payload.variantId,
      unitId: payload.unitId,
      quantity: payload.quantity as string | number,
      idempotencyKey: payload.idempotencyKey,
      notes: payload.notes as string | null | undefined,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Opening stock recorded successfully.",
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
