import { NextRequest, NextResponse } from "next/server";

import {
  createCatalogueCategory,
  listCatalogueCategories,
} from "@/lib/services/catalogue-category.service";
import { validateCsrfRequest } from "@/lib/services/csrf.service";
import { requireShopContext } from "@/lib/services/require-shop-context.service";
import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import { errorResponse, handleRouteError, NO_STORE_HEADERS } from "@/lib/utils/api-error-handler";
import { parsePositiveInteger } from "@/lib/utils/helper-functions";
import { createCatalogueCategorySchema } from "@/lib/validations/catalogue-category.schema";

export async function GET(request: NextRequest) {
  try {
    await requireShopPermission(HELAPOZ_PERMISSIONS.PRODUCTS_CATEGORIES_VIEW);
    const context = await requireShopContext();

    const searchParams = request.nextUrl.searchParams;

    const search = searchParams.get("search") ?? undefined;
    const status = searchParams.get("status") ?? undefined;
    const parentId = searchParams.get("parent_id");
    const page = parsePositiveInteger(searchParams.get("page"), 1);
    const pageSize = parsePositiveInteger(searchParams.get("pageSize"), 10);

    if (page === null || pageSize === null) {
      return errorResponse(
        "Invalid pagination parameters.",
        "INVALID_PAGINATION",
        400,
        NO_STORE_HEADERS,
      );
    }

    if (pageSize > 50) {
      return errorResponse(
        "Page size cannot exceed 50.",
        "INVALID_PAGE_SIZE",
        400,
        NO_STORE_HEADERS,
      );
    }

    const result = await listCatalogueCategories({
      search,
      status: status as "ACTIVE" | "ARCHIVED" | "ALL" | undefined,
      ...(parentId !== null
        ? { parent_id: parentId || null }
        : {}),
      page,
      pageSize,
    });

    return NextResponse.json({
      context: context.shopId,
      success: true,
      data: result,
    },
    {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: NextRequest) {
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

    await requireShopPermission(HELAPOZ_PERMISSIONS.PRODUCTS_CATEGORIES_ADD);
    const context = await requireShopContext();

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

    const validation = createCatalogueCategorySchema.safeParse(body);

    if (!validation.success) {
      return errorResponse(
        "Invalid category data.",
        "VALIDATION_ERROR",
        400,
        NO_STORE_HEADERS,
        { errors: validation.error.flatten().fieldErrors },
      );
    }

    const category = await createCatalogueCategory(validation.data);

    return NextResponse.json(
      {
        context: context.shopId,
        success: true,
        message: "Category created successfully.",
        data: { category },
      },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    return handleRouteError(error);
  }
}