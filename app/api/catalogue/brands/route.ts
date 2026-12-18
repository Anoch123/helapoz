
import { NextRequest, NextResponse } from "next/server";

import { createCatalogueBrand,
  listCatalogueBrands,
} from "@/lib/services/catalogue-brand.service";
import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import { validateCsrfRequest } from "@/lib/services/csrf.service";
import { errorResponse, handleRouteError, NO_STORE_HEADERS } from "@/lib/utils/api-error-handler";
import { parsePositiveInteger } from "@/lib/utils/helper-functions";
import { createCatalogueBrandSchema } from "@/lib/validations/catalogue-brand.schema";

export async function GET(request: NextRequest) {
  try {
    await requireShopPermission(HELAPOZ_PERMISSIONS.PRODUCTS_BRANDS_VIEW);

    const searchParams = request.nextUrl.searchParams;

    const search = searchParams.get("search") ?? undefined;
    const status = searchParams.get("status") ?? undefined;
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

    if (
      status &&
      !["ACTIVE", "ARCHIVED", "ALL"].includes(status)
    ) {
      return errorResponse(
        "Invalid brand status filter.",
        "VALIDATION_ERROR",
        400,
        NO_STORE_HEADERS,
      );
    }

    const result = await listCatalogueBrands({
      search,
      status: status as "ACTIVE" | "ARCHIVED" | "ALL" | undefined,
      page,
      pageSize,
    });

    return NextResponse.json({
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

    await requireShopPermission(HELAPOZ_PERMISSIONS.PRODUCTS_BRANDS_ADD);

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

    const validation = createCatalogueBrandSchema.safeParse(body);

    if (!validation.success) {
      return errorResponse(
        "Invalid brand data.",
        "VALIDATION_ERROR",
        400,
        NO_STORE_HEADERS,
        { errors: validation.error.flatten().fieldErrors },
      );
    }

    const brand = await createCatalogueBrand(validation.data);

    return NextResponse.json(
      {
        success: true,
        message: "Brand created successfully.",
        data: { brand },
      },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
