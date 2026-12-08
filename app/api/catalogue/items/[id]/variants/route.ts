
import { NextRequest, NextResponse } from "next/server";

import {
  createCatalogueVariant,
  listCatalogueVariants,
  CatalogueVariantError,
} from "@/lib/services/catalogue-variant.service";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { handleRouteError, NO_STORE_HEADERS } from "@/lib/utils/api-error-handler";
import { validateCsrfRequest } from "@/lib/services/csrf.service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _request: NextRequest,
  { params }: RouteContext,
) {
  try {
    await requireShopPermission("products.view");

    const { id } = await params;

    const variants = await listCatalogueVariants(id, true);

    return NextResponse.json(
      {
        success: true,
        data: variants,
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

export async function POST(
  request: NextRequest,
  { params }: RouteContext,
) {
  try {
    validateCsrfRequest(request);

    await requireShopPermission("products.variants.manage");

    const { id } = await params;
    const body = await request.json();

    const variant = await createCatalogueVariant(id, body);

    return NextResponse.json(
      {
        success: true,
        message: "Variant created successfully.",
        data: variant,
      },
      {
        status: 201,
        headers: NO_STORE_HEADERS,
      },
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
