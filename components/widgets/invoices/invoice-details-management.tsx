"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  CalendarDays,
  CreditCard,
  Printer,
  Receipt,
  RefreshCw,
  Wallet,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useInvoiceDetails } from "@/hooks/use-invoice-details";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BASICSYSTEMDATA } from "@/lib/constants/helper-constants";
import { useCurrentUser } from "@/hooks/use-current-user";

interface InvoiceDetailsManagementProps {
  invoiceId: string;
  /** Shown at the top of the printed invoice. Optional. */
  companyName?: string;
}

type Invoice = NonNullable<ReturnType<typeof useInvoiceDetails>["invoice"]>;

/* ---------- helpers ---------- */

function formatDate(value: string | null | undefined) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-LK", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(date);
}

function formatAmount(value: number | string, currency: string) {
  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

const STATUS_STYLES = {
  success: {
    badge:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-400",
    dot: "bg-emerald-500",
    accent: "border-l-emerald-500",
    chip: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400",
    bar: "bg-emerald-500",
  },
  warning: {
    badge:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-400",
    dot: "bg-amber-500",
    accent: "border-l-amber-500",
    chip: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400",
    bar: "bg-amber-500",
  },
  danger: {
    badge:
      "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-400",
    dot: "bg-red-500",
    accent: "border-l-red-500",
    chip: "bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400",
    bar: "bg-red-500",
  },
  neutral: {
    badge: "text-muted-foreground",
    dot: "bg-muted-foreground/60",
    accent: "border-l-border",
    chip: "bg-muted text-muted-foreground",
    bar: "bg-foreground/60",
  },
} as const;

function getStatusTone(status: string): keyof typeof STATUS_STYLES {
  switch (status) {
    case "PAID":
    case "CONFIRMED":
      return "success";
    case "PENDING":
    case "PARTIALLY_PAID":
      return "warning";
    case "OVERDUE":
    case "REJECTED":
    case "VOID":
      return "danger";
    default:
      return "neutral";
  }
}

function StatusBadge({ status }: { status: string }) {
  const tone = STATUS_STYLES[getStatusTone(status)];

  return (
    <Badge
      variant="outline"
      className={cn("gap-1.5 whitespace-nowrap font-medium", tone.badge)}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", tone.dot)} />
      {formatLabel(status)}
    </Badge>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/invoices"
      className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="h-4 w-4" />
      Invoices
    </Link>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="truncate font-semibold tabular-nums">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

/* ---------- print view ---------- */

function PrintView({
  invoice,
  companyName,
  paidAmount,
  balanceDue,
  isSettled,
  shopName,
}: {
  invoice: Invoice;
  companyName?: string;
  paidAmount: number;
  balanceDue: number;
  isSettled: boolean;
  shopName: string;
}) {
  const currency = invoice.currency;
  const hasDiscount = Number(invoice.discount) > 0;

  return (
    <div
      id="invoice-print-root"
      className="bg-white p-0 text-[13px] leading-relaxed text-neutral-900"
    >
      <style>{`
        #invoice-print-root { display: none; }
        @media print {
          @page { size: A4; margin: 14mm; }
          html, body { background: #fff !important; }
          body > *:not(#invoice-print-root) { display: none !important; }
          #invoice-print-root { display: block !important; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          tr, li { break-inside: avoid; }
        }
      `}</style>

      {/* Masthead */}
      <div className="flex items-start justify-between border-b-2 border-neutral-900 pb-5">
        <div>
          {companyName && (
            <p className="text-base font-semibold">{companyName}</p>
          )}
          <p className="text-3xl font-semibold tracking-tight">
            {BASICSYSTEMDATA.appNameCapitalize} Invoice
          </p>
          {shopName && (
            <p className="mt-1 text-neutral-600">
              {BASICSYSTEMDATA.appNameCapitalize} invoice for shop {shopName}
            </p>
          )}
        </div>

        <div className="text-right">
          <p className="text-lg font-semibold">{invoice.invoice_number}</p>
          <p className="text-neutral-600">{formatLabel(invoice.status)}</p>
        </div>
      </div>

      {/* Dates */}
      <div className="grid grid-cols-4 gap-4 border-b border-neutral-300 py-5">
        {[
          ["Issued", formatDate(invoice.issued_at)],
          ["Due", formatDate(invoice.due_at)],
          ["Paid", formatDate(invoice.paid_at)],
          [
            "Billing period",
            invoice.billing_period_start || invoice.billing_period_end
              ? `${formatDate(invoice.billing_period_start)} – ${formatDate(invoice.billing_period_end)}`
              : "—",
          ],
        ].map(([label, value]) => (
          <div key={label}>
            <p className="text-xs text-neutral-500">{label}</p>
            <p className="font-medium">{value}</p>
          </div>
        ))}
      </div>

      {/* Items */}
      <table className="mt-6 w-full border-collapse">
        <thead>
          <tr className="border-b border-neutral-900 text-left text-xs text-neutral-500">
            <th className="py-2 font-medium">Description</th>
            <th className="py-2 text-right font-medium">Qty</th>
            <th className="py-2 text-right font-medium">Unit price</th>
            <th className="py-2 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item) => (
            <tr key={item.id} className="border-b border-neutral-200 align-top">
              <td className="py-2.5 pr-4">
                <p className="font-medium">{item.description}</p>
                <p className="text-xs text-neutral-500">
                  {formatLabel(item.item_type)}
                </p>
              </td>
              <td className="py-2.5 text-right tabular-nums">
                {item.quantity}
              </td>
              <td className="whitespace-nowrap py-2.5 text-right tabular-nums">
                {formatAmount(item.unit_price, currency)}
              </td>
              <td className="whitespace-nowrap py-2.5 text-right tabular-nums">
                {formatAmount(
                  item.line_total ?? item.quantity * Number(item.unit_price),
                  currency,
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="ml-auto mt-5 w-72 space-y-1.5">
        <div className="flex justify-between">
          <span className="text-neutral-600">Subtotal</span>
          <span className="tabular-nums">
            {formatAmount(invoice.subtotal, currency)}
          </span>
        </div>

        {hasDiscount && (
          <div className="flex justify-between">
            <span className="text-neutral-600">Discount</span>
            <span className="tabular-nums">
              −{formatAmount(invoice.discount, currency)}
            </span>
          </div>
        )}

        <div className="flex justify-between border-t border-neutral-300 pt-1.5 font-semibold">
          <span>Total</span>
          <span className="tabular-nums">
            {formatAmount(invoice.total, currency)}
          </span>
        </div>

        <div className="flex justify-between">
          <span className="text-neutral-600">Paid</span>
          <span className="tabular-nums">
            {formatAmount(paidAmount, currency)}
          </span>
        </div>

        <div className="flex justify-between border-t-2 border-neutral-900 pt-1.5 text-base font-semibold">
          <span>Balance due</span>
          <span className="tabular-nums">
            {formatAmount(balanceDue, currency)}
          </span>
        </div>

        {isSettled && (
          <p className="pt-1 text-right text-xs font-semibold uppercase tracking-wide text-neutral-700">
            Paid in full
          </p>
        )}
      </div>

      {/* Payments */}
      {invoice.payments.length > 0 && (
        <div className="mt-8">
          <p className="mb-2 font-semibold">Payments</p>
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-neutral-900 text-left text-neutral-500">
                <th className="py-1.5 font-medium">Date</th>
                <th className="py-1.5 font-medium">Method</th>
                <th className="py-1.5 font-medium">Reference</th>
                <th className="py-1.5 font-medium">Status</th>
                <th className="py-1.5 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.payments.map((payment) => (
                <tr key={payment.id} className="border-b border-neutral-200">
                  <td className="py-1.5">{formatDate(payment.payment_date)}</td>
                  <td className="py-1.5">
                    {formatLabel(payment.payment_method)}
                  </td>
                  <td className="break-all py-1.5">
                    {payment.transaction_reference ?? "—"}
                  </td>
                  <td className="py-1.5">{formatLabel(payment.status)}</td>
                  <td className="py-1.5 text-right tabular-nums">
                    {formatAmount(payment.amount, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Notes */}
      {invoice.notes && (
        <div className="mt-8">
          <p className="mb-1 font-semibold">Notes</p>
          <p className="whitespace-pre-wrap text-neutral-700">
            {invoice.notes}
          </p>
        </div>
      )}

      <p className="mt-10 border-t border-neutral-200 pt-3 text-xs text-neutral-500">
        Printed on {formatDate(new Date().toISOString())}
      </p>
    </div>
  );
}

/* ---------- component ---------- */

export function InvoiceDetailsManagement({
  invoiceId,
  companyName,
}: InvoiceDetailsManagementProps) {
  const { invoice, loading, error, refresh } = useInvoiceDetails(invoiceId);
  const user = useCurrentUser();

  // The print view is portaled to <body>, so it must wait for the client.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-live="polite">
        <div className="space-y-3">
          <div className="h-4 w-20 animate-pulse rounded bg-muted" />
          <div className="h-8 w-56 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-36 animate-pulse rounded-xl bg-muted" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="h-72 animate-pulse rounded-xl bg-muted lg:col-span-2" />
          <div className="h-72 animate-pulse rounded-xl bg-muted" />
        </div>
        <span className="sr-only">Loading invoice…</span>
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="space-y-4">
        <BackLink />

        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Receipt className="h-6 w-6" />
            </span>

            <div className="space-y-1">
              <p className="font-medium">We couldn’t load this invoice</p>
              <p className="text-sm text-muted-foreground">
                {error ?? "The invoice was not found."}
              </p>
            </div>

            <Button variant="outline" onClick={refresh}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Try again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  /* ---- payment figures ----
     Confirmed payments count as paid. If the invoice itself is marked PAID,
     or confirmed payments cover the total, it is treated as settled. */
  const total = Number(invoice.total) || 0;
  const confirmedPaid = invoice.payments
    .filter((payment) => payment.status === "CONFIRMED")
    .reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);

  const isSettled =
    invoice.status === "PAID" || (total > 0 && total - confirmedPaid <= 0);
  const paidAmount = isSettled ? Math.max(confirmedPaid, total) : confirmedPaid;
  const balanceDue = isSettled ? 0 : Math.max(total - confirmedPaid, 0);
  const paidPercent = isSettled
    ? 100
    : total > 0
      ? Math.min((confirmedPaid / total) * 100, 100)
      : 0;

  const tone = STATUS_STYLES[getStatusTone(invoice.status)];
  const hasDiscount = Number(invoice.discount) > 0;
  const hasBillingPeriod =
    invoice.billing_period_start || invoice.billing_period_end;

  return (
    <>
      <div className="space-y-6 print:hidden">
        {/* Header */}
        <div className="space-y-3">
          <BackLink />

          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-semibold tracking-tight">
                  {invoice.invoice_number}
                </h2>
                <StatusBadge status={invoice.status} />
              </div>

              <p className="text-sm text-muted-foreground">
                {formatLabel(invoice.invoice_type)} invoice
                {hasBillingPeriod &&
                  ` · ${formatDate(invoice.billing_period_start)} – ${formatDate(invoice.billing_period_end)}`}
              </p>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={refresh}>
                <RefreshCw className="mr-2 h-4 w-4" />
                Refresh
              </Button>
              <Button size="sm" onClick={() => window.print()}>
                <Printer className="mr-2 h-4 w-4" />
                Print invoice
              </Button>
            </div>
          </div>
        </div>

        {/* Hero: balance owed, or amount paid once settled */}
        <Card className={cn("overflow-hidden border-l-4", tone.accent)}>
          <CardContent className="grid gap-6 p-6 md:grid-cols-2 md:items-center">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">
                {isSettled ? "Amount paid" : "Balance due"}
              </p>
              <p className="text-4xl font-semibold tracking-tight tabular-nums">
                {formatAmount(
                  isSettled ? paidAmount : balanceDue,
                  invoice.currency,
                )}
              </p>
              <p className="text-sm text-muted-foreground">
                {isSettled
                  ? `Paid in full${invoice.paid_at ? ` on ${formatDate(invoice.paid_at)}` : ""} · No balance remaining`
                  : `Due ${formatDate(invoice.due_at)}`}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-muted-foreground">
                  {formatAmount(paidAmount, invoice.currency)} of{" "}
                  {formatAmount(total, invoice.currency)} paid
                </span>
                <span className="font-medium tabular-nums">
                  {Math.round(paidPercent)}%
                </span>
              </div>

              <div
                className="h-2.5 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(paidPercent)}
                aria-label="Amount paid"
              >
                <div
                  className={cn("h-full rounded-full transition-all", tone.bar)}
                  style={{ width: `${paidPercent}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick facts */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            icon={Receipt}
            label="Invoice total"
            value={formatAmount(invoice.total, invoice.currency)}
          />
          <StatTile
            icon={Wallet}
            label="Paid so far"
            value={formatAmount(paidAmount, invoice.currency)}
          />
          <StatTile
            icon={CalendarDays}
            label="Issued"
            value={formatDate(invoice.issued_at)}
          />
          <StatTile
            icon={CalendarClock}
            label="Due"
            value={formatDate(invoice.due_at)}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main column */}
          <div className="space-y-6 lg:col-span-2">
            {/* Items */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Items</CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">
                {invoice.items.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    This invoice has no items.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border">
                    <Table>
                      <TableHeader className="bg-muted/40">
                        <TableRow>
                          <TableHead>Description</TableHead>
                          <TableHead className="text-right">Qty</TableHead>
                          <TableHead className="text-right">
                            Unit price
                          </TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                        </TableRow>
                      </TableHeader>

                      <TableBody>
                        {invoice.items.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell className="min-w-48">
                              <p className="font-medium">{item.description}</p>
                              <p className="text-xs text-muted-foreground">
                                {formatLabel(item.item_type)}
                              </p>
                            </TableCell>

                            <TableCell className="text-right tabular-nums">
                              {item.quantity}
                            </TableCell>

                            <TableCell className="whitespace-nowrap text-right tabular-nums">
                              {formatAmount(item.unit_price, invoice.currency)}
                            </TableCell>

                            <TableCell className="whitespace-nowrap text-right font-medium tabular-nums">
                              {formatAmount(
                                item.line_total ??
                                  item.quantity * Number(item.unit_price),
                                invoice.currency,
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}

                <dl className="ml-auto w-full max-w-xs divide-y rounded-lg bg-muted/40 px-4 text-sm">
                  <Field label="Subtotal">
                    <span className="tabular-nums">
                      {formatAmount(invoice.subtotal, invoice.currency)}
                    </span>
                  </Field>

                  {hasDiscount && (
                    <Field label="Discount">
                      <span className="tabular-nums">
                        −{formatAmount(invoice.discount, invoice.currency)}
                      </span>
                    </Field>
                  )}

                  <Field label="Total">
                    <span className="text-base font-semibold tabular-nums">
                      {formatAmount(invoice.total, invoice.currency)}
                    </span>
                  </Field>
                </dl>
              </CardContent>
            </Card>

            {/* Payments timeline */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Payments</CardTitle>
              </CardHeader>

              <CardContent>
                {invoice.payments.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No payments recorded yet.
                  </p>
                ) : (
                  <ol className="relative space-y-6 border-l pl-8">
                    {invoice.payments.map((payment) => {
                      const paymentTone =
                        STATUS_STYLES[getStatusTone(payment.status)];

                      return (
                        <li key={payment.id} className="relative">
                          <span
                            className={cn(
                              "absolute -left-[3.0625rem] flex h-8 w-8 items-center justify-center rounded-full ring-4 ring-card",
                              paymentTone.chip,
                            )}
                          >
                            <CreditCard className="h-4 w-4" />
                          </span>

                          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0 space-y-1">
                              <p className="font-semibold tabular-nums">
                                {formatAmount(
                                  payment.amount,
                                  invoice.currency,
                                )}
                              </p>

                              <p className="text-sm text-muted-foreground">
                                {formatLabel(payment.payment_method)} ·{" "}
                                {formatDate(payment.payment_date)}
                              </p>

                              {payment.transaction_reference && (
                                <p className="break-all text-sm text-muted-foreground">
                                  Ref:{" "}
                                  <span className="font-mono text-xs">
                                    {payment.transaction_reference}
                                  </span>
                                </p>
                              )}

                              {payment.confirmed_at && (
                                <p className="text-sm text-muted-foreground">
                                  Confirmed {formatDate(payment.confirmed_at)}
                                </p>
                              )}

                              {payment.notes && (
                                <p className="mt-2 whitespace-pre-wrap rounded-md bg-muted/50 px-3 py-2 text-sm">
                                  {payment.notes}
                                </p>
                              )}
                            </div>

                            <StatusBadge status={payment.status} />
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Side column */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Details</CardTitle>
              </CardHeader>

              <CardContent>
                <dl className="divide-y">
                  <Field label="Type">
                    {formatLabel(invoice.invoice_type)}
                  </Field>
                  <Field label="Issued">{formatDate(invoice.issued_at)}</Field>
                  <Field label="Due">{formatDate(invoice.due_at)}</Field>
                  <Field label="Paid">{formatDate(invoice.paid_at)}</Field>
                  {hasBillingPeriod && (
                    <Field label="Billing period">
                      {formatDate(invoice.billing_period_start)} –{" "}
                      {formatDate(invoice.billing_period_end)}
                    </Field>
                  )}
                </dl>
              </CardContent>
            </Card>

            {invoice.notes && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Notes</CardTitle>
                </CardHeader>

                <CardContent>
                  <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                    {invoice.notes}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {mounted &&
        createPortal(
          <PrintView
            invoice={invoice}
            companyName={companyName}
            paidAmount={paidAmount}
            balanceDue={balanceDue}
            isSettled={isSettled}
            shopName={user?.shop?.name ?? ""}
          />,
          document.body,
        )}
    </>
  );
}