
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireShopContext } from "./require-shop-context.service";
import { SystemInvoiceItem, SystemInvoiceListItem, SystemInvoiceListParams, SystemInvoicePayment } from "../types/helper.type";

export class SystemInvoiceError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = "InvoiceError";
  }
}

const SYSTEM_INVOICE_SELECT = `
  id,
  invoice_number,
  shop_id,
  subscription_id,
  invoice_type,
  status,
  billing_period_start,
  billing_period_end,
  subtotal,
  discount,
  total,
  currency,
  issued_at,
  due_at,
  paid_at,
  notes,
  created_at,
  updated_at
`;

function handleDatabaseError(error: {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
}): never {
  console.error("System Invoice database error:", {
    code: error.code,
    message: error.message,
    details: error.details,
    hint: error.hint,
  });

  throw new SystemInvoiceError(
    "Unable to retrieve invoices.",
    500,
    "INVOICE_DATABASE_ERROR",
  );
}

export async function listSystemInvoices(
  params: SystemInvoiceListParams = {},
): Promise<{
  invoices: SystemInvoiceListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  const context = await requireShopContext();
  const admin = createAdminClient();

  const safePage = Math.max(1, Math.floor(params.page ?? 1));
  const safePageSize = Math.min(
    50,
    Math.max(1, Math.floor(params.pageSize ?? 10)),
  );

  const from = (safePage - 1) * safePageSize;
  const to = from + safePageSize - 1;

  let query = admin
    .from("invoices")
    .select(SYSTEM_INVOICE_SELECT, { count: "exact" })
    .eq("shop_id", context.shopId)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (params.search?.trim()) {
    query = query.ilike(
      "invoice_number",
      `%${params.search.trim()}%`,
    );
  }

  if (params.status && params.status !== "ALL") {
    query = query.eq("status", params.status);
  }

  if (params.type && params.type !== "ALL") {
    query = query.eq("invoice_type", params.type);
  }

  if (params.dateFrom) {
    query = query.gte(
      "issued_at",
      `${params.dateFrom}T00:00:00.000Z`,
    );
  }

  if (params.dateTo) {
    const nextDay = new Date(`${params.dateTo}T00:00:00.000Z`);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);

    query = query.lt("issued_at", nextDay.toISOString());
  }

  const { data, count, error } = await query;

  if (error) {
    handleDatabaseError(error);
  }

  return {
    invoices: (data ?? []) as unknown as SystemInvoiceListItem[],
    total: count ?? 0,
    page: safePage,
    pageSize: safePageSize,
    totalPages: Math.ceil((count ?? 0) / safePageSize),
  };
}

export interface SystemInvoiceDetails extends SystemInvoiceListItem {
  items: SystemInvoiceItem[];
  payments: SystemInvoicePayment[];
}

export async function getSystemInvoiceById(
  invoiceId: string,
): Promise<SystemInvoiceDetails> {
  const context = await requireShopContext();
  const admin = createAdminClient();

  const { data: invoice, error: invoiceError } = await admin
    .from("invoices")
    .select(SYSTEM_INVOICE_SELECT)
    .eq("shop_id", context.shopId)
    .eq("id", invoiceId)
    .maybeSingle();

  if (invoiceError) {
    handleDatabaseError(invoiceError);
  }

  if (!invoice) {
    throw new SystemInvoiceError(
      "Invoice not found.",
      404,
      "INVOICE_NOT_FOUND",
    );
  }

  const [itemsResult, paymentsResult] = await Promise.all([
    admin
      .from("invoice_items")
      .select(`
        id,
        invoice_id,
        item_type,
        description,
        quantity,
        unit_price,
        line_total,
        created_at
      `)
      .eq("invoice_id", invoiceId)
      .order("created_at", { ascending: true }),

    admin
      .from("payments")
      .select(`
        id,
        invoice_id,
        shop_id,
        amount,
        payment_method,
        status,
        transaction_reference,
        payment_date,
        notes,
        confirmed_at,
        created_at,
        updated_at
      `)
      .eq("invoice_id", invoiceId)
      .eq("shop_id", context.shopId)
      .order("created_at", { ascending: false }),
  ]);

  if (itemsResult.error) {
    handleDatabaseError(itemsResult.error);
  }

  if (paymentsResult.error) {
    handleDatabaseError(paymentsResult.error);
  }

  return {
    ...(invoice as unknown as SystemInvoiceListItem),
    items: (itemsResult.data ?? []) as unknown as SystemInvoiceItem[],
    payments: (paymentsResult.data ?? []) as unknown as SystemInvoicePayment[],
  };
}