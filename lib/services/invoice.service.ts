
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireShopContext } from "./require-shop-context.service";

export type InvoiceStatus =
  | "DRAFT"
  | "PENDING"
  | "PARTIALLY_PAID"
  | "PAID"
  | "OVERDUE"
  | "VOID";

export type InvoiceType =
  | "SUBSCRIPTION"
  | "ADDITIONAL_USERS"
  | "ADJUSTMENT"
  | "ADD_ON_PURCHASE";

export interface InvoiceListParams {
  search?: string;
  status?: InvoiceStatus | "ALL";
  type?: InvoiceType | "ALL";
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}

export interface InvoiceListItem {
  id: string;
  invoice_number: string;
  shop_id: string;
  subscription_id: string | null;
  invoice_type: InvoiceType;
  status: InvoiceStatus;
  billing_period_start: string | null;
  billing_period_end: string | null;
  subtotal: number;
  discount: number;
  total: number;
  currency: string;
  issued_at: string | null;
  due_at: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export class InvoiceError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = "InvoiceError";
  }
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  item_type: string;
  description: string;
  quantity: number;
  unit_price: number;
  line_total: number | null;
  created_at: string;
}

export interface InvoicePayment {
  id: string;
  invoice_id: string;
  shop_id: string;
  amount: number;
  payment_method: "BANK_TRANSFER" | "CASH" | "OTHER";
  status: "PENDING" | "CONFIRMED" | "REJECTED" | "REFUNDED";
  transaction_reference: string | null;
  payment_date: string | null;
  notes: string | null;
  confirmed_at: string | null;
  created_at: string;
  updated_at: string;
}

const INVOICE_SELECT = `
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
  console.error("Invoice database error:", {
    code: error.code,
    message: error.message,
    details: error.details,
    hint: error.hint,
  });

  throw new InvoiceError(
    "Unable to retrieve invoices.",
    500,
    "INVOICE_DATABASE_ERROR",
  );
}

export async function listInvoices(
  params: InvoiceListParams = {},
): Promise<{
  invoices: InvoiceListItem[];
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
    .select(INVOICE_SELECT, { count: "exact" })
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
    invoices: (data ?? []) as unknown as InvoiceListItem[],
    total: count ?? 0,
    page: safePage,
    pageSize: safePageSize,
    totalPages: Math.ceil((count ?? 0) / safePageSize),
  };
}

export interface InvoiceDetails extends InvoiceListItem {
  items: InvoiceItem[];
  payments: InvoicePayment[];
}

export async function getInvoiceById(
  invoiceId: string,
): Promise<InvoiceDetails> {
  const context = await requireShopContext();
  const admin = createAdminClient();

  const { data: invoice, error: invoiceError } = await admin
    .from("invoices")
    .select(INVOICE_SELECT)
    .eq("shop_id", context.shopId)
    .eq("id", invoiceId)
    .maybeSingle();

  if (invoiceError) {
    handleDatabaseError(invoiceError);
  }

  if (!invoice) {
    throw new InvoiceError(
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
    ...(invoice as unknown as InvoiceListItem),
    items: (itemsResult.data ?? []) as unknown as InvoiceItem[],
    payments: (paymentsResult.data ?? []) as unknown as InvoicePayment[],
  };
}