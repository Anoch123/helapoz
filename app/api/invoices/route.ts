
import { NextRequest, NextResponse } from "next/server";

import {
  listInvoices,
  type InvoiceStatus,
  type InvoiceType,
} from "@/lib/services/invoice.service";

import { requireShopContext } from "@/lib/services/require-shop-context.service";
import { requireShopPermission } from "@/lib/services/require-shop-permission.service";

import {
  errorResponse,
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";

import { parsePositiveInteger } from "@/lib/utils/helper-functions";

const INVOICE_STATUSES: InvoiceStatus[] = [
  "DRAFT",
  "PENDING",
  "PARTIALLY_PAID",
  "PAID",
  "OVERDUE",
  "VOID",
];

const INVOICE_TYPES: InvoiceType[] = [
  "SUBSCRIPTION",
  "ADDITIONAL_USERS",
  "ADJUSTMENT",
  "ADD_ON_PURCHASE",
];

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export async function GET(request: NextRequest) {
  try {
    await requireShopPermission("invoices.view");

    const context = await requireShopContext();
    const searchParams = request.nextUrl.searchParams;

    const search = searchParams.get("search")?.trim() || undefined;
    const status = searchParams.get("status") ?? undefined;
    const type = searchParams.get("type") ?? undefined;
    const dateFrom = searchParams.get("dateFrom") ?? undefined;
    const dateTo = searchParams.get("dateTo") ?? undefined;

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
        "Page and page size must be positive integers.",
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

    if (search && search.length > 100) {
      return errorResponse(
        "Search text cannot exceed 100 characters.",
        "INVALID_SEARCH",
        400,
      );
    }

    if (
      status &&
      status !== "ALL" &&
      !INVOICE_STATUSES.includes(status as InvoiceStatus)
    ) {
      return errorResponse(
        "Invalid invoice status.",
        "INVALID_INVOICE_STATUS",
        400,
      );
    }

    if (
      type &&
      type !== "ALL" &&
      !INVOICE_TYPES.includes(type as InvoiceType)
    ) {
      return errorResponse(
        "Invalid invoice type.",
        "INVALID_INVOICE_TYPE",
        400,
      );
    }

    if (dateFrom && !isValidDate(dateFrom)) {
      return errorResponse(
        "Invalid start date.",
        "INVALID_DATE_FROM",
        400,
      );
    }

    if (dateTo && !isValidDate(dateTo)) {
      return errorResponse(
        "Invalid end date.",
        "INVALID_DATE_TO",
        400,
      );
    }

    if (dateFrom && dateTo && dateFrom > dateTo) {
      return errorResponse(
        "Start date cannot be later than end date.",
        "INVALID_DATE_RANGE",
        400,
      );
    }

    const result = await listInvoices({
      search,
      status: status as InvoiceStatus | "ALL" | undefined,
      type: type as InvoiceType | "ALL" | undefined,
      dateFrom,
      dateTo,
      page,
      pageSize,
    });

    return NextResponse.json(
      {
        context: context.shopId,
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
