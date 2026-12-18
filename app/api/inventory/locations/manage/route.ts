
import { NextRequest, NextResponse } from "next/server";

import { validateCsrfRequest } from "@/lib/services/csrf.service";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

import {
  getInventoryLocationManagementData,
  requestAdditionalInventoryLocation,
} from "@/lib/services/inventory-location.service";

import {
  errorResponse,
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";

// GET: Retrieve inventory location management data.
export async function GET() {
  try {
    const data = await getInventoryLocationManagementData();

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

// POST: Request an additional inventory location.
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

    await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_LOCATIONS_CREATE);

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
      !("locationCode" in body) ||
      typeof body.locationCode !== "string" ||
      !("name" in body) ||
      typeof body.name !== "string"
    ) {
      return errorResponse(
        "Location code and location name are required.",
        "VALIDATION_ERROR",
        400,
        NO_STORE_HEADERS,
      );
    }

    const locationType =
      "locationType" in body ? body.locationType : undefined;

    const description =
      "description" in body ? body.description : undefined;

    const allowNegativeStock =
      "allowNegativeStock" in body
        ? body.allowNegativeStock
        : false;

    if (
      locationType !== undefined &&
      typeof locationType !== "string"
    ) {
      return errorResponse(
        "Invalid location type.",
        "VALIDATION_ERROR",
        400,
        NO_STORE_HEADERS,
      );
    }

    if (
      description !== undefined &&
      description !== null &&
      typeof description !== "string"
    ) {
      return errorResponse(
        "Invalid location description.",
        "VALIDATION_ERROR",
        400,
        NO_STORE_HEADERS,
      );
    }

    if (typeof allowNegativeStock !== "boolean") {
      return errorResponse(
        "Invalid negative stock setting.",
        "VALIDATION_ERROR",
        400,
        NO_STORE_HEADERS,
      );
    }

    const purchase = await requestAdditionalInventoryLocation({
      locationCode: body.locationCode,
      name: body.name,
      description: description as string | null | undefined,
      locationType: locationType as
        | "STORE"
        | "WAREHOUSE"
        | "BRANCH"
        | "OTHER"
        | undefined,
      allowNegativeStock,
    });

    return NextResponse.json(
      {
        success: true,
        message:
          purchase.purchase_status === "ACTIVE"
            ? "Inventory location created successfully."
            : "Inventory location purchase created. Payment is required before activation.",
        data: {
          purchase,
        },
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
