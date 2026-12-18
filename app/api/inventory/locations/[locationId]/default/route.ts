
import { NextRequest, NextResponse } from "next/server";

import { validateCsrfRequest } from "@/lib/services/csrf.service";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

import { setDefaultInventoryLocation } from "@/lib/services/inventory-location.service";

import {
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";

type RouteContext = {
  params: Promise<{
    locationId: string;
  }>;
};

export async function POST(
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

    await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_LOCATIONS_MAKE_DEFAULT_SHOP);

    const { locationId } = await params;

    const data = await setDefaultInventoryLocation(locationId);

    return NextResponse.json(
      {
        success: true,
        message: "Default inventory location updated successfully.",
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
