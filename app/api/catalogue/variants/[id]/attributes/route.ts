
import { NextRequest, NextResponse } from "next/server";

import {
  listVariantAttributeValues,
  saveVariantAttributeValues,
  CatalogueVariantError,
} from "@/lib/services/catalogue-variant.service";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { validateCsrfRequest } from "@/lib/services/csrf.service";
import { handleRouteError, NO_STORE_HEADERS } from "@/lib/utils/api-error-handler";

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

    const values = await listVariantAttributeValues(id);

    return NextResponse.json(
      {
        success: true,
        data: values,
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

export async function PUT(
  request: NextRequest,
  { params }: RouteContext,
) {
  try {
    validateCsrfRequest(request);

    await requireShopPermission("products.variants.manage");

    const { id } = await params;
    const body = await request.json();

    if (!Array.isArray(body.values)) {
      return NextResponse.json(
        {
          success: false,
          message: "Attribute values must be provided as an array.",
          code: "INVALID_ATTRIBUTE_VALUES",
        },
        {
          status: 400,
          headers: NO_STORE_HEADERS,
        },
      );
    }

    const values = await saveVariantAttributeValues(id, body.values);

    return NextResponse.json(
      {
        success: true,
        message: "Variant attributes saved successfully.",
        data: values,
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
