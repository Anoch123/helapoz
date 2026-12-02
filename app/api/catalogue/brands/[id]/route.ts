
import { NextRequest, NextResponse } from "next/server";

import {
  getCatalogueBrandById,
  updateCatalogueBrand,
  CatalogueBrandError,
} from "@/lib/services/catalogue-brand.service";
import {
  requireShopPermission,
  ShopPermissionError,
} from "@/lib/services/require-shop-permission.service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function handleError(error: unknown) {
  if (
    error instanceof CatalogueBrandError ||
    error instanceof ShopPermissionError
  ) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: error.code,
          message: error.message,
        },
      },
      { status: error.status }
    );
  }

  if (error instanceof SyntaxError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INVALID_JSON",
          message: "Invalid request body.",
        },
      },
      { status: 400 }
    );
  }

  console.error("Catalogue brand API error:", error);

  return NextResponse.json(
    {
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Something went wrong. Please try again.",
      },
    },
    { status: 500 }
  );
}

export async function GET(
  _request: NextRequest,
  { params }: RouteContext
) {
  try {
    await requireShopPermission("products.brands.view");

    const { id } = await params;

    const brand = await getCatalogueBrandById(id);

    return NextResponse.json({
      success: true,
      data: { brand },
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    await requireShopPermission("products.brands.update");

    const { id } = await params;
    const body = await request.json();

    const brand = await updateCatalogueBrand(id, body);

    return NextResponse.json({
      success: true,
      message: "Brand details updated successfully.",
      data: { brand },
    });
  } catch (error) {
    return handleError(error);
  }
}
