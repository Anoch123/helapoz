
import { NextRequest, NextResponse } from "next/server";

import {
  updateCatalogueCategoryStatus,
} from "@/lib/services/catalogue-category.service";
import { handleRouteError } from "@/lib/utils/api-error-handler";
import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import { requireShopContext } from "@/lib/services/require-shop-context.service";
import { validateCsrfRequest } from "@/lib/services/csrf.service";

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

    await requireShopPermission(HELAPOZ_PERMISSIONS.PRODUCTS_CATEGORIES_UPDATE_STATUS);
    const context = await requireShopContext();

    const { id } = await params;
    const body = await request.json();

    const category = await updateCatalogueCategoryStatus(id, body);

    return NextResponse.json({
      context: context.shopId,
      success: true,
      message: "Category status updated successfully.",
      data: { category },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
