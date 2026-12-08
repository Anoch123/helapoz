
import { NextRequest, NextResponse } from "next/server";

import {
  listCatalogueItemAttributes,
  createCatalogueItemAttribute,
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

    const attributes = await listCatalogueItemAttributes(id);

    return NextResponse.json(
      {
        success: true,
        data: attributes,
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

    const attribute = await createCatalogueItemAttribute(id, body);

    return NextResponse.json(
      {
        success: true,
        message: "Item attribute created successfully.",
        data: attribute,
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
