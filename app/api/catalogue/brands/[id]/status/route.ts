
import { NextRequest, NextResponse } from "next/server";

import {
  updateCatalogueBrandStatus,
} from "@/lib/services/catalogue-brand.service";
import {
  requireShopPermission,
} from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import { requireShopContext } from "@/lib/services/require-shop-context.service";
import { validateCsrfRequest } from "@/lib/services/csrf.service";
import { handleRouteError } from "@/lib/utils/api-error-handler";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const csrfError = validateCsrfRequest(request);
    if (csrfError) return csrfError;

    await requireShopPermission(HELAPOZ_PERMISSIONS.PRODUCTS_BRANDS_UPDATE_STATUS);
    const context = await requireShopContext();

    const { id } = await params;
    const body = await request.json();

    const brand = await updateCatalogueBrandStatus(id, body);

    return NextResponse.json({
      context: context.shopId,
      success: true,
      message: "Brand status updated successfully.",
      data: { brand },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
