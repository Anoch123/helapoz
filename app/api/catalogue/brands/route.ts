
import { NextRequest, NextResponse } from "next/server";

import {
  createCatalogueBrand,
  listCatalogueBrands,
  CatalogueBrandError,
} from "@/lib/services/catalogue-brand.service";
import { requireShopPermission, ShopPermissionError } from "@/lib/services/require-shop-permission.service";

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

  console.error("Catalogue brands API error:", error);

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

export async function GET(request: NextRequest) {
  try {
    await requireShopPermission("products.brands.view");

    const searchParams = request.nextUrl.searchParams;

    const search = searchParams.get("search") ?? undefined;
    const status = searchParams.get("status") ?? undefined;

    if (
      status &&
      !["ACTIVE", "ARCHIVED", "ALL"].includes(status)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid brand status filter.",
          },
        },
        { status: 400 }
      );
    }

    const result = await listCatalogueBrands({
      search,
      status: status as "ACTIVE" | "ARCHIVED" | "ALL" | undefined,
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireShopPermission("products.brands.add");

    const body = await request.json();

    const brand = await createCatalogueBrand(body);

    return NextResponse.json(
      {
        success: true,
        message: "Brand created successfully.",
        data: { brand },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleError(error);
  }
}
