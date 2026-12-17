
import "server-only";

import { NextResponse } from "next/server";

import { ShopContextError } from "@/lib/services/require-shop-context.service";
import { ShopPermissionError } from "@/lib/services/require-shop-permission.service";
import { ShopUserServiceError } from "@/lib/services/shop-user.service";

import { CatalogueCategoryError } from "@/lib/services/catalogue-category.service";
import { CatalogueBrandError } from "@/lib/services/catalogue-brand.service";
import { ProductError } from "@/lib/services/catalogue-products.service";
import { InventoryLocationError } from "@/lib/services/inventory-location.service";
import { SystemInvoiceError } from "@/lib/services/system.invoice.service";
import { StockTransferError } from "@/lib/services/stock-transfer.service";
import { StockReceiptError } from "@/lib/services/stock-receipt.service";
import { StockIssueError } from "@/lib/services/stock-issue.service";
import { OpeningStockError } from "@/lib/services/opening-stock.service";
import { StockAdjustmentError } from "@/lib/services/inventory-adjustment.service";
import { InventoryReportError } from "@/lib/services/inventory-reports.service";

export const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

export function errorResponse(
  message: string,
  code: string,
  status: number,
  headers?: HeadersInit,
  extra?: Record<string, unknown>,
) {
  return NextResponse.json(
    {
      success: false,
      message,
      code,
      ...(extra ?? {}),
    },
    {
      status,
      headers: {
        ...NO_STORE_HEADERS,
        ...Object.fromEntries(
          new Headers(headers).entries(),
        ),
      },
    },
  );
}

export function handleRouteError(error: unknown) {
  // Shop context errors
  if (error instanceof ShopContextError) {
    return errorResponse(
      error.message,
      error.code,
      error.status,
    );
  }

  // Shop permission errors
  if (error instanceof ShopPermissionError) {
    return errorResponse(
      error.message,
      error.code,
      error.status,
    );
  }

  // Shop user service errors
  if (error instanceof ShopUserServiceError) {
    return errorResponse(
      error.message,
      error.code,
      error.status,
    );
  }

  // Catalogue category errors
  if (error instanceof CatalogueCategoryError) {
    return errorResponse(
      error.message,
      error.code,
      error.status,
    );
  }

  // Catalogue brand errors
  if (error instanceof CatalogueBrandError) {
    return errorResponse(
      error.message,
      error.code,
      error.status,
    );
  }

  // Product errors
  if (error instanceof ProductError) {
    return errorResponse(
      error.message,
      error.code,
      error.status,
    );
  }

  // Inventory location errors
  if (error instanceof InventoryLocationError) {
    return errorResponse(
      error.message,
      error.code,
      error.status,
    );
  }

  // Stock transfer errors
  if (error instanceof StockTransferError) {
    return errorResponse(
      error.message,
      error.code,
      error.status,
    );
  }

  // Stock receipt errors
  if (error instanceof StockReceiptError) {
    return errorResponse(
      error.message,
      error.code,
      error.status,
    );
  }

  // Stock issue errors
  if (error instanceof StockIssueError) {
    return errorResponse(
      error.message,
      error.code,
      error.status,
    );
  }

  // Opening stock errors
  if (error instanceof OpeningStockError) {
    return errorResponse(
      error.message,
      error.code,
      error.status,
    );
  }

  // Stock adjustment errors
  if (error instanceof StockAdjustmentError) {
    return errorResponse(
      error.message,
      error.code,
      error.status,
    );
  }

  // Inventory report errors
  if (error instanceof InventoryReportError) {
    return errorResponse(
      error.message,
      error.code,
      error.status,
    );
  }

  // Invoice errors
  if (error instanceof SystemInvoiceError) {
    return errorResponse(
      error.message,
      error.code,
      error.status,
    );
  }

  // Unexpected errors
  console.error("API request failed:", error);

  return errorResponse(
    "An unexpected error occurred.",
    "INTERNAL_SERVER_ERROR",
    500,
  );
}
