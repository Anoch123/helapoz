
import { NextRequest, NextResponse } from "next/server";

import {
  createStockAdjustment,
  getStockAdjustments,
} from "@/lib/services/inventory-adjustment.service";

import { validateCsrfRequest } from "@/lib/services/csrf.service";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

import {
  errorResponse,
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";

export async function GET(request: NextRequest) {
  try {
    await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_ADJUSTMENTS_VIEW);

    const searchParams = new URL(request.url).searchParams;

    const status = searchParams.get("status");
    const locationId = searchParams.get("locationId");
    const search = searchParams.get("search");
    const limitParam = searchParams.get("limit");
    const offsetParam = searchParams.get("offset");

    if (
      status &&
      !["DRAFT", "POSTED", "CANCELLED"].includes(status)
    ) {
      return errorResponse(
        "Invalid adjustment status.",
        "VALIDATION_ERROR",
        400,
      );
    }

    if (
      limitParam !== null &&
      (!/^\d+$/.test(limitParam) || Number(limitParam) < 1)
    ) {
      return errorResponse(
        "Invalid pagination limit.",
        "VALIDATION_ERROR",
        400,
      );
    }

    if (
      offsetParam !== null &&
      !/^\d+$/.test(offsetParam)
    ) {
      return errorResponse(
        "Invalid pagination offset.",
        "VALIDATION_ERROR",
        400,
      );
    }

    const data = await getStockAdjustments({
      status: status as
        | "DRAFT"
        | "POSTED"
        | "CANCELLED"
        | undefined,
      locationId: locationId || undefined,
      search: search || undefined,
      limit: limitParam ? Number(limitParam) : undefined,
      offset: offsetParam ? Number(offsetParam) : undefined,
    });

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

    await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_ADJUSTMENTS_MANAGE);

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

    const { reason, notes } = input;

    if (typeof reason !== "string" || !reason.trim()) {
      return errorResponse(
        "Adjustment reason is required.",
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

    const result = await createStockAdjustment({
      reason,
      notes: notes as string | null | undefined,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Stock adjustment created successfully.",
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
