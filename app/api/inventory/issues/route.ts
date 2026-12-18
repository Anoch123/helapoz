
import { NextRequest, NextResponse } from "next/server";

import {
  createStockIssue,
  getStockIssueOptions,
} from "@/lib/services/stock-issue.service";

import { validateCsrfRequest } from "@/lib/services/csrf.service";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

import { isValidUuid } from "@/lib/utils/helper-functions";

import {
  errorResponse,
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";

export async function GET() {
  try {
    const data = await getStockIssueOptions();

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

    await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_ISSUE_MANAGE);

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
      !isValidUuid(variantId) ||
      typeof unitId !== "string" ||
      !isValidUuid(unitId) ||
      (typeof quantity !== "string" &&
        typeof quantity !== "number") ||
      typeof idempotencyKey !== "string" ||
      !idempotencyKey.trim() ||
      idempotencyKey.trim().length > 200
    ) {
      return errorResponse(
        "Valid variant, unit, quantity and idempotency key are required.",
        "VALIDATION_ERROR",
        400,
      );
    }

    if (
      referenceType !== undefined &&
      referenceType !== null &&
      (typeof referenceType !== "string" ||
        referenceType.length > 100)
    ) {
      return errorResponse(
        "Reference type must not exceed 100 characters.",
        "VALIDATION_ERROR",
        400,
      );
    }

    if (
      referenceId !== undefined &&
      referenceId !== null &&
      (typeof referenceId !== "string" ||
        !isValidUuid(referenceId))
    ) {
      return errorResponse(
        "Reference ID must be a valid UUID.",
        "VALIDATION_ERROR",
        400,
      );
    }

    if (
      notes !== undefined &&
      notes !== null &&
      (typeof notes !== "string" || notes.length > 1000)
    ) {
      return errorResponse(
        "Notes must not exceed 1000 characters.",
        "VALIDATION_ERROR",
        400,
      );
    }

    const result = await createStockIssue({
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
        message: "Stock issued successfully.",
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
