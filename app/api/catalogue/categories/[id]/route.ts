
import { NextRequest, NextResponse } from "next/server";

import {
  getCatalogueCategoryById,
  updateCatalogueCategory,
  CatalogueCategoryError,
} from "@/lib/services/catalogue-category.service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function handleError(error: unknown) {
  if (error instanceof CatalogueCategoryError) {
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

  console.error("Catalogue category API error:", error);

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
    const { id } = await params;

    const category = await getCatalogueCategoryById(id);

    return NextResponse.json({
      success: true,
      data: { category },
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
    const { id } = await params;
    const body = await request.json();

    const category = await updateCatalogueCategory(id, body);

    return NextResponse.json({
      success: true,
      message: "Category details updated successfully.",
      data: { category },
    });
  } catch (error) {
    return handleError(error);
  }
}
