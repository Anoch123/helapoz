import { NextRequest, NextResponse } from "next/server";

import {
  createCatalogueCategory,
  listCatalogueCategories,
  CatalogueCategoryError,
} from "@/lib/services/catalogue-category.service";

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

  console.error("Catalogue categories API error.");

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
    const searchParams = request.nextUrl.searchParams;

    const search = searchParams.get("search") ?? undefined;
    const status = searchParams.get("status") ?? undefined;
    const parentId = searchParams.get("parent_id");

    const result = await listCatalogueCategories({
      search,
      status: status as "ACTIVE" | "ARCHIVED" | "ALL" | undefined,
      ...(parentId !== null
        ? { parent_id: parentId || null }
        : {}),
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
    const body = await request.json();

    const category = await createCatalogueCategory(body);

    return NextResponse.json(
      {
        success: true,
        message: "Category created successfully.",
        data: { category },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleError(error);
  }
}