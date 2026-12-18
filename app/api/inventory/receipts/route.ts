
import { NextRequest, NextResponse } from "next/server";

import {
  createStockReceipt,
  getStockReceiptOptions,
} from "@/lib/services/stock-receipt.service";

import { validateCsrfRequest } from "@/lib/services/csrf.service";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

import {
  errorResponse,
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";

export async function GET() {
  try {
    const data = await getStockReceiptOptions();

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

export async function POST(request: NextRequest) {
  try {
    const csrfError = await validateCsrfRequest(request);

    if (csrfError) return csrfError;

    await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_RECEIPTS_ADD);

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

    const {
      variantId,
      unitId,
      quantity,
      idempotencyKey,
      referenceType,
      referenceId,
      notes,
    } = input;

    if (
      typeof variantId !== "string" ||
      typeof unitId !== "string" ||
      (typeof quantity !== "string" &&
        typeof quantity !== "number") ||
      typeof idempotencyKey !== "string"
    ) {
      return errorResponse(
        "Variant, unit, quantity and idempotency key are required.",
        "VALIDATION_ERROR",
        400,
      );
    }

    if (
      referenceType !== undefined &&
      referenceType !== null &&
      typeof referenceType !== "string"
    ) {
      return errorResponse(
        "Invalid reference type.",
        "VALIDATION_ERROR",
        400,
      );
    }

    if (
      referenceId !== undefined &&
      referenceId !== null &&
      typeof referenceId !== "string"
    ) {
      return errorResponse(
        "Invalid reference ID.",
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

    const result = await createStockReceipt({
      variantId,
      unitId,
      quantity,
      idempotencyKey,
      referenceType: referenceType as string | null | undefined,
      referenceId: referenceId as string | null | undefined,
      notes: notes as string | null | undefined,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Stock received successfully.",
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
