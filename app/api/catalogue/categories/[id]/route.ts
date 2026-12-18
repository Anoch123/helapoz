
import { NextRequest, NextResponse } from "next/server";

import {
  getCatalogueCategoryById,
  updateCatalogueCategory,
} from "@/lib/services/catalogue-category.service";
import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import { validateCsrfRequest } from "@/lib/services/csrf.service";
import { handleRouteError } from "@/lib/utils/api-error-handler";
import { requireShopContext } from "@/lib/services/require-shop-context.service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _request: NextRequest,
  { params }: RouteContext
) {
  try {
    await requireShopPermission(HELAPOZ_PERMISSIONS.PRODUCTS_CATEGORIES_VIEW);
    const context = await requireShopContext();

    const { id } = await params;

    const category = await getCatalogueCategoryById(id);

    return NextResponse.json({
      context: context.shopId,
      success: true,
      data: { category },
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

    await requireShopPermission(HELAPOZ_PERMISSIONS.PRODUCTS_CATEGORIES_UPDATE);
    const context = await requireShopContext();

    const { id } = await params;
    const body = await request.json();

    const category = await updateCatalogueCategory(id, body);

    return NextResponse.json({
      context: context.shopId,
      success: true,
      message: "Category details updated successfully.",
      data: { category },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
