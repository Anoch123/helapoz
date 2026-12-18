
import { NextRequest, NextResponse } from "next/server";

import {
  createStockTransfer,
  getStockTransfers,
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

const TRANSFER_STATUSES = [
  "DRAFT",
  "IN_TRANSIT",
  "COMPLETED",
  "CANCELLED",
] as const;

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    const statusValue = searchParams.get("status");
    const locationId = searchParams.get("locationId") || undefined;
    const sourceLocationId =
      searchParams.get("sourceLocationId") || undefined;
    const destinationLocationId =
      searchParams.get("destinationLocationId") || undefined;
    const search = searchParams.get("search") || undefined;

    if (
      statusValue &&
      !TRANSFER_STATUSES.includes(
        statusValue as (typeof TRANSFER_STATUSES)[number],
      )
    ) {
      return errorResponse(
        "Invalid transfer status.",
        "INVALID_TRANSFER_STATUS",
        400,
      );
    }

    for (const [label, value] of [
      ["inventory", locationId],
      ["source", sourceLocationId],
      ["destination", destinationLocationId],
    ] as const) {
      if (value && !isValidUuid(value)) {
        return errorResponse(
          `Invalid ${label} inventory location.`,
          "INVALID_LOCATION_ID",
          400,
        );
      }
    }

    if (search && search.length > 100) {
      return errorResponse(
        "Search cannot exceed 100 characters.",
        "INVALID_SEARCH",
        400,
      );
    }

    const limitValue = searchParams.get("limit");
    const offsetValue = searchParams.get("offset");

    const limit = limitValue ? Number(limitValue) : 20;
    const offset = offsetValue ? Number(offsetValue) : 0;

    if (
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 100 ||
      !Number.isSafeInteger(offset) ||
      offset < 0
    ) {
      return errorResponse(
        "Invalid pagination parameters.",
        "INVALID_PAGINATION",
        400,
      );
    }

    const result = await getStockTransfers({
      status: statusValue
        ? (statusValue as (typeof TRANSFER_STATUSES)[number])
        : undefined,
      locationId,
      sourceLocationId,
      destinationLocationId,
      search,
      limit,
      offset,
    });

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

export async function POST(request: NextRequest) {
  try {
    const csrfError = await validateCsrfRequest(request);

    if (csrfError) return csrfError;

    await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_TRANSFERS_CREATE);

    let body: {
      sourceLocationId?: string;
      destinationLocationId?: string;
      notes?: string | null;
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

    if (
      typeof body.destinationLocationId !== "string" ||
      !body.destinationLocationId
    ) {
      return errorResponse(
        "Select a destination inventory location.",
        "DESTINATION_LOCATION_REQUIRED",
        400,
      );
    }

    if (
      body.sourceLocationId !== undefined &&
      (typeof body.sourceLocationId !== "string" ||
        !body.sourceLocationId)
    ) {
      return errorResponse(
        "Invalid source inventory location.",
        "INVALID_SOURCE_LOCATION",
        400,
      );
    }

    if (!isValidUuid(body.destinationLocationId)) {
      return errorResponse(
        "Invalid destination inventory location.",
        "INVALID_DESTINATION_LOCATION",
        400,
      );
    }

    if (
      body.sourceLocationId &&
      !isValidUuid(body.sourceLocationId)
    ) {
      return errorResponse(
        "Invalid source inventory location.",
        "INVALID_SOURCE_LOCATION",
        400,
      );
    }

    if (
      body.notes !== undefined &&
      body.notes !== null &&
      typeof body.notes !== "string"
    ) {
      return errorResponse(
        "Notes must be text.",
        "INVALID_TRANSFER_NOTES",
        400,
      );
    }

    if (typeof body.notes === "string" && body.notes.length > 1000) {
      return errorResponse(
        "Notes cannot exceed 1000 characters.",
        "INVALID_TRANSFER_NOTES",
        400,
      );
    }

    const result = await createStockTransfer({
      sourceLocationId: body.sourceLocationId,
      destinationLocationId: body.destinationLocationId,
      notes: body.notes,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Stock transfer created successfully.",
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
