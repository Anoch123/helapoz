import { NextRequest, NextResponse } from "next/server";

import { validateCsrfRequest } from "@/lib/services/csrf.service";
import { requireShopContext } from "@/lib/services/require-shop-context.service";
import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { errorResponse, handleRouteError, NO_STORE_HEADERS } from "@/lib/utils/api-error-handler";

type RouteHandlerContext = {
  shopId: string;
  userId: string;
  shop: {
    id: string;
    shopCode: string;
    name: string;
    businessType: string | null;
  };
  membership: {
    id: string;
    role: "SHOP_ADMIN" | "SHOP_USER";
  };
  subscription: {
    accessType: "ACTIVE" | "GRACE_PERIOD";
  };
};

type RouteHandler<Input = unknown, Output = unknown> = (
  request: NextRequest,
  context: RouteHandlerContext,
  params?: Record<string, string>,
  input?: Input,
) => Promise<Output | NextResponse>;

export function createRouteHandler<Input = unknown, Output = unknown>({
  permission,
  method = "GET",
  handler,
}: {
  permission: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  handler: RouteHandler<Input, Output>;
}) {
  return async function route(
    request: NextRequest,
    { params }: { params: Promise<Record<string, string>> },
  ) {
    // CSRF check for mutating methods (everything except GET).
    if (method !== "GET") {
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
    }

    try {
      await requireShopPermission(permission);
      const context = await requireShopContext();

      let parsedInput: Input | undefined;

      if (method !== "GET") {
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
        parsedInput = body as Input;
      }

      const resolvedParams = await params;

      const result = await handler(
        request,
        {
          shopId: context.shopId,
          userId: context.userId,
          shop: context.shop,
          membership: context.membership,
          subscription: context.subscription,
        },
        resolvedParams,
        parsedInput,
      );

      if (result instanceof NextResponse) {
        return result;
      }

      return NextResponse.json(
        { success: true, data: result },
        { status: 200, headers: NO_STORE_HEADERS },
      );
    } catch (error) {
      return handleRouteError(error);
    }
  };
}

export { NO_STORE_HEADERS };
