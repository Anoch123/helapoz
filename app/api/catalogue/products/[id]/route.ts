
import { NextRequest, NextResponse } from "next/server";

import {
  getProductById,
  updateProduct,
} from "@/lib/services/catalogue-products.service";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import { validateCsrfRequest } from "@/lib/services/csrf.service";

import {
  errorResponse,
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _request: NextRequest,
  { params }: RouteContext,
) {
  try {
    await requireShopPermission(HELAPOZ_PERMISSIONS.PRODUCTS_VIEW);

    const { id } = await params;

    const product = await getProductById(id);

    return NextResponse.json(
      {
        success: true,
        data: { product },
      },
      {
        status: 200,
        headers: NO_STORE_HEADERS,
      },
    );
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: RouteContext,
) {
  try {
    const csrfError = validateCsrfRequest(request);
    if (csrfError) {
      csrfError.headers.set(
        "Cache-Control",
        NO_STORE_HEADERS["Cache-Control"],
      );
      csrfError.headers.set("Pragma", "no-cache");
      csrfError.headers.set("Expires", "0");
      return csrfError;
    }

    await requireShopPermission(HELAPOZ_PERMISSIONS.PRODUCTS_UPDATE);

    const { id } = await params;

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return errorResponse(
        "Invalid JSON request body.",
        "INVALID_REQUEST_BODY",
        400,
        NO_STORE_HEADERS,
      );
    }

    const product = await updateProduct(id, body);

    return NextResponse.json(
      {
        success: true,
        message: "Product updated successfullyzzzzz.",
        data: { product },
      },
      {
        status: 200,
        headers: NO_STORE_HEADERS,
      },
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
