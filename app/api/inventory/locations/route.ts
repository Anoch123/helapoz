
import { NextRequest, NextResponse } from "next/server";

import {
  getActiveInventoryLocations,
  setActiveInventoryLocation,
} from "@/lib/services/inventory-location.service";

import { validateCsrfRequest } from "@/lib/services/csrf.service";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

import {
  errorResponse,
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";

// GET: List active inventory locations
export async function GET() {
  try {
    const locations = await getActiveInventoryLocations();

    return NextResponse.json(
      {
        success: true,
        data: {
          locations,
        },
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

// PATCH: Change the current user's active inventory location
export async function PATCH(request: NextRequest) {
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
      !("locationId" in body) ||
      typeof body.locationId !== "string"
    ) {
      return errorResponse(
        "A valid inventory location ID is required.",
        "VALIDATION_ERROR",
        400,
        NO_STORE_HEADERS,
      );
    }

    const location = await setActiveInventoryLocation(
      body.locationId,
    );

    return NextResponse.json(
      {
        success: true,
        message: "Active inventory location updated successfully.",
        data: {
          location,
        },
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
