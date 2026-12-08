
import { NextRequest, NextResponse } from "next/server";

import {
  listVariantPrices,
  saveVariantPrice,
  deleteVariantPrice,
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
    await requireShopPermission("products.pricing.view");

    const { id } = await params;

    const prices = await listVariantPrices(id);

    return NextResponse.json(
      {
        success: true,
        data: prices,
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

    await requireShopPermission("products.pricing.manage");

    const { id } = await params;
    const body = await request.json();

    const price = await saveVariantPrice(id, body);

    return NextResponse.json(
      {
        success: true,
        message: "Variant price saved successfully.",
        data: price,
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

export async function DELETE(
  request: NextRequest,
  { params }: RouteContext,
) {
  try {
    validateCsrfRequest(request);

    await requireShopPermission("products.pricing.manage");

    const { id } = await params;
    const priceListId = request.nextUrl.searchParams.get("priceListId");

    if (!priceListId) {
      return NextResponse.json(
        {
          success: false,
          message: "Price list ID is required.",
          code: "PRICE_LIST_ID_REQUIRED",
        },
        {
          status: 400,
          headers: NO_STORE_HEADERS,
        },
      );
    }

    await deleteVariantPrice(id, priceListId);

    return NextResponse.json(
      {
        success: true,
        message: "Variant price deleted successfully.",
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
