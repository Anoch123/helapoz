
import { NextRequest, NextResponse } from "next/server";

import { validateCsrfRequest } from "@/lib/services/csrf.service";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

import {
  updateInventoryLocation,
} from "@/lib/services/inventory-location.service";

import {
  errorResponse,
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";

type RouteContext = {
  params: Promise<{
    locationId: string;
  }>;
};

const LOCATION_TYPES = [
  "STORE",
  "WAREHOUSE",
  "BRANCH",
  "OTHER",
] as const;

export async function PATCH(
  request: NextRequest,
  { params }: RouteContext,
) {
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

    await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_LOCATIONS_UPDATE);

    const { locationId } = await params;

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

    if (typeof body !== "object" || body === null) {
      return errorResponse(
        "Invalid inventory location details.",
        "VALIDATION_ERROR",
        400,
        NO_STORE_HEADERS,
      );
    }

    const payload = body as Record<string, unknown>;

    if (
      typeof payload.name !== "string" ||
      !payload.name.trim() ||
      payload.name.trim().length > 150
    ) {
      return errorResponse(
        "Enter a valid inventory location name.",
        "INVALID_LOCATION_NAME",
        400,
        NO_STORE_HEADERS,
      );
    }

    if (
      typeof payload.locationType !== "string" ||
      !LOCATION_TYPES.includes(
        payload.locationType as (typeof LOCATION_TYPES)[number],
      )
    ) {
      return errorResponse(
        "Invalid inventory location type.",
        "INVALID_LOCATION_TYPE",
        400,
        NO_STORE_HEADERS,
      );
    }

    if (typeof payload.allowNegativeStock !== "boolean") {
      return errorResponse(
        "Invalid negative stock setting.",
        "INVALID_NEGATIVE_STOCK_SETTING",
        400,
        NO_STORE_HEADERS,
      );
    }

    if (
      payload.description !== undefined &&
      payload.description !== null &&
      typeof payload.description !== "string"
    ) {
      return errorResponse(
        "Invalid location description.",
        "INVALID_DESCRIPTION",
        400,
        NO_STORE_HEADERS,
      );
    }

    if (
      typeof payload.description === "string" &&
      payload.description.length > 1000
    ) {
      return errorResponse(
        "Location description cannot exceed 1000 characters.",
        "INVALID_DESCRIPTION",
        400,
        NO_STORE_HEADERS,
      );
    }

    const data = await updateInventoryLocation(locationId, {
      name: payload.name,
      description: payload.description as string | null | undefined,
      locationType: payload.locationType as
        | "STORE"
        | "WAREHOUSE"
        | "BRANCH"
        | "OTHER",
      allowNegativeStock: payload.allowNegativeStock,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Inventory location updated successfully.",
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
