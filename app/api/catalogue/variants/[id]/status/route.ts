
import { NextRequest, NextResponse } from "next/server";

import {
  updateCatalogueVariantStatus,
  CatalogueVariantError,
} from "@/lib/services/catalogue-variant.service";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { validateCsrfRequest } from "@/lib/services/csrf.service";
import { handleRouteError, NO_STORE_HEADERS } from "@/lib/utils/api-error-handler";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(
  request: NextRequest,
  { params }: RouteContext,
) {
  try {
    validateCsrfRequest(request);

    await requireShopPermission("products.variants.manage");

    const { id } = await params;
    const body = await request.json();

    const variant = await updateCatalogueVariantStatus(id, body);

    return NextResponse.json(
      {
        success: true,
        message: "Variant status updated successfully.",
        data: variant,
      },
      { headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    if (error instanceof CatalogueVariantError) {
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
