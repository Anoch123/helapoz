
import { NextRequest, NextResponse } from "next/server";

import {
  getCatalogueBrandById,
  updateCatalogueBrand,
} from "@/lib/services/catalogue-brand.service";
import {
  requireShopPermission,
} from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import { validateCsrfRequest } from "@/lib/services/csrf.service";
import { handleRouteError } from "@/lib/utils/api-error-handler";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _request: NextRequest,
  { params }: RouteContext
) {
  try {
    await requireShopPermission(HELAPOZ_PERMISSIONS.PRODUCTS_BRANDS_VIEW);

    const { id } = await params;

    const brand = await getCatalogueBrandById(id);

    return NextResponse.json({
      success: true,
      data: { brand },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const csrfError = validateCsrfRequest(request);
    if (csrfError) return csrfError;

    await requireShopPermission(HELAPOZ_PERMISSIONS.PRODUCTS_BRANDS_UPDATE);

    const { id } = await params;
    const body = await request.json();

    const brand = await updateCatalogueBrand(id, body);

    return NextResponse.json({
      success: true,
      message: "Brand details updated successfully.",
      data: { brand },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
