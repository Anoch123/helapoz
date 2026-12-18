
import { NextRequest, NextResponse } from "next/server";

import {
  requireShopContext,
} from "@/lib/services/require-shop-context.service";

import {
  createShopUser,
  getShopUsers,
} from "@/lib/services/shop-user.service";

import { validateCsrfRequest } from "@/lib/services/csrf.service";
import { createShopUserSchema } from "@/lib/validations/shop-user.validation";
import { errorResponse, handleRouteError, NO_STORE_HEADERS } from "@/lib/utils/api-error-handler";
import { parsePositiveInteger } from "@/lib/utils/helper-functions";
import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

/**
 * GET /api/shop/users
 *
 * Retrieves Shop Users belonging to the authenticated shop.
 * Supports pagination through page and pageSize query parameters.
 */
export async function GET(request: NextRequest) {
  try {
    await requireShopPermission(HELAPOZ_PERMISSIONS.STAFF_VIEW);
    const context = await requireShopContext();

    const searchParams = request.nextUrl.searchParams;

    const page = parsePositiveInteger(
      searchParams.get("page"),
      1,
    );

    const pageSize = parsePositiveInteger(
      searchParams.get("pageSize"),
      10,
    );

    if (page === null || pageSize === null) {
      return errorResponse(
        "Invalid pagination parameters.",
        "INVALID_PAGINATION",
        400,
      );
    }

    if (pageSize > 50) {
      return errorResponse(
        "Page size cannot exceed 50.",
        "INVALID_PAGE_SIZE",
        400,
      );
    }

    const result = await getShopUsers(
      context.shopId,
      page,
      pageSize,
    );

    return NextResponse.json(
      {
        success: true,
        data: result,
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


/**
 * POST /api/shop/users
 *
 * Creates a new Shop User and assigns an available purchased seat.
 */
export async function POST(request: NextRequest) {
  try {
    // Validate CSRF before processing the request.
    const csrfError = validateCsrfRequest(request);

    await requireShopPermission(HELAPOZ_PERMISSIONS.STAFF_CREATE);

    if (csrfError) {
      csrfError.headers.set(
        "Cache-Control",
        "no-store, no-cache, must-revalidate",
      );
      csrfError.headers.set("Pragma", "no-cache");

      return csrfError;
    }

    const context = await requireShopContext();

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return errorResponse(
        "Invalid JSON request body.",
        "INVALID_REQUEST_BODY",
        400,
      );
    }

    const validation = createShopUserSchema.safeParse(body);

    if (!validation.success) {
      return errorResponse(
        "Please check the submitted staff information.",
        "VALIDATION_ERROR",
        422,
        NO_STORE_HEADERS,
        { errors: validation.error.flatten().fieldErrors },
      );
    }

    const result = await createShopUser(
      context.shopId,
      context.userId,
      validation.data,
    );

    return NextResponse.json(
      {
        success: true,
        message: "Shop User created successfully.",
        data: result,
      },
      {
        status: 201,
        headers: NO_STORE_HEADERS,
      },
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
