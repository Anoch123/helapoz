
import { NextResponse } from "next/server";

import {
  listMeasurementUnits,
  MeasurementUnitError,
} from "@/lib/services/measurement-units.service";
import { handleRouteError, NO_STORE_HEADERS } from "@/lib/utils/api-error-handler";
import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

export async function GET() {
  try {
    await requireShopPermission(HELAPOZ_PERMISSIONS.PRODUCTS_VIEW);

    const units = await listMeasurementUnits();

    return NextResponse.json(
      {
        success: true,
        data: units,
      },
      {
        status: 200,
        headers: NO_STORE_HEADERS,
      },
    );
  } catch (error) {
    if (error instanceof MeasurementUnitError) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
          code: error.code,
        },
        {
          status: error.status,
          headers: NO_STORE_HEADERS,
        },
      );
    }

    return handleRouteError(error);
  }
}
