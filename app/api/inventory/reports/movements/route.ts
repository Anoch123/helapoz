
import { NextRequest, NextResponse } from "next/server";

import {
  getStockMovementReport,
  InventoryReportError,
} from "@/lib/services/inventory-reports.service";

import { ShopContextError } from "@/lib/services/require-shop-context.service";
import {
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";
import { ShopPermissionError } from "@/lib/services/require-shop-permission.service";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const MAX_SEARCH_LENGTH = 100;
const MAX_LIMIT = 100;

const MOVEMENT_TYPES = new Set([
  "OPENING",
  "RECEIPT",
  "ISSUE",
  "SALE",
  "RETURN_IN",
  "RETURN_OUT",
  "ADJUSTMENT_IN",
  "ADJUSTMENT_OUT",
  "TRANSFER_IN",
  "TRANSFER_OUT",
]);

function badRequest(message: string, code: string) {
  return NextResponse.json(
    {
      success: false,
      message,
      code,
    },
    {
      status: 400,
      headers: NO_STORE_HEADERS,
    },
  );
}

function isValidDate(value: string) {
  if (!DATE_REGEX.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;

    const locationId = params.get("locationId");
    const search = params.get("search");
    const movementType = params.get("movementType");
    const variantId = params.get("variantId");
    const fromDate = params.get("fromDate");
    const toDate = params.get("toDate");

    const rawLimit = params.get("limit");
    const rawOffset = params.get("offset");

    if (locationId && !UUID_REGEX.test(locationId)) {
      return badRequest(
        "Invalid inventory location ID.",
        "INVALID_LOCATION_ID",
      );
    }

    if (variantId && !UUID_REGEX.test(variantId)) {
      return badRequest(
        "Invalid product variant ID.",
        "INVALID_VARIANT_ID",
      );
    }

    if (search && search.length > MAX_SEARCH_LENGTH) {
      return badRequest(
        `Search must not exceed ${MAX_SEARCH_LENGTH} characters.`,
        "SEARCH_TOO_LONG",
      );
    }

    if (
      movementType &&
      !MOVEMENT_TYPES.has(movementType)
    ) {
      return badRequest(
        "Invalid inventory movement type.",
        "INVALID_MOVEMENT_TYPE",
      );
    }

    if (fromDate && !isValidDate(fromDate)) {
      return badRequest(
        "Invalid From Date. Use a valid YYYY-MM-DD date.",
        "INVALID_FROM_DATE",
      );
    }

    if (toDate && !isValidDate(toDate)) {
      return badRequest(
        "Invalid To Date. Use a valid YYYY-MM-DD date.",
        "INVALID_TO_DATE",
      );
    }

    if (fromDate && toDate && fromDate > toDate) {
      return badRequest(
        "From Date cannot be later than To Date.",
        "INVALID_DATE_RANGE",
      );
    }

    let limit: number | undefined;
    let offset: number | undefined;

    if (rawLimit !== null) {
      if (!/^\d+$/.test(rawLimit)) {
        return badRequest(
          "Limit must be a positive whole number.",
          "INVALID_LIMIT",
        );
      }

      limit = Number(rawLimit);

      if (
        !Number.isSafeInteger(limit) ||
        limit < 1 ||
        limit > MAX_LIMIT
      ) {
        return badRequest(
          `Limit must be between 1 and ${MAX_LIMIT}.`,
          "INVALID_LIMIT",
        );
      }
    }

    if (rawOffset !== null) {
      if (!/^\d+$/.test(rawOffset)) {
        return badRequest(
          "Offset must be a non-negative whole number.",
          "INVALID_OFFSET",
        );
      }

      offset = Number(rawOffset);

      if (!Number.isSafeInteger(offset)) {
        return badRequest(
          "Offset is outside the supported range.",
          "INVALID_OFFSET",
        );
      }
    }

    const data = await getStockMovementReport({
      locationId: locationId || undefined,
      search: search || undefined,
      movementType: movementType || undefined,
      variantId: variantId || undefined,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      limit,
      offset,
    });

    return NextResponse.json(
      {
        success: true,
        data,
      },
      {
        headers: NO_STORE_HEADERS,
      },
    );
  } catch (error) {
    if (
      error instanceof InventoryReportError ||
      error instanceof ShopPermissionError ||
      error instanceof ShopContextError
    ) {
      return handleRouteError(error);
    }

    console.error("Stock movements API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to retrieve inventory movement history.",
        code: "STOCK_MOVEMENTS_FAILED",
      },
      {
        status: 500,
        headers: NO_STORE_HEADERS,
      },
    );
  }
}
