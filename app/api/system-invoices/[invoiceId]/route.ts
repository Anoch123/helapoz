
import { NextRequest, NextResponse } from "next/server";

import { getSystemInvoiceById } from "@/lib/services/system.invoice.service";

import { requireShopContext } from "@/lib/services/require-shop-context.service";
import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

import {
  errorResponse,
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";

type RouteContext = {
  params: Promise<{
    invoiceId: string;
  }>;
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: NextRequest,
  { params }: RouteContext,
) {
  try {
    await requireShopPermission(HELAPOZ_PERMISSIONS.SYSTEM_INVOICES_VIEW);

    const context = await requireShopContext();
    const { invoiceId } = await params;

    if (!UUID_REGEX.test(invoiceId)) {
      return errorResponse(
        "Invalid invoice ID.",
        "INVALID_INVOICE_ID",
        400,
      );
    }

    const invoice = await getSystemInvoiceById(invoiceId);

    return NextResponse.json(
      {
        context: context.shopId,
        success: true,
        data: invoice,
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
