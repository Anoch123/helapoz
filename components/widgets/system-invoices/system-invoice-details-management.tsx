"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  CalendarClock,
  CalendarDays,
  CreditCard,
  Printer,
  Receipt,
  RefreshCw,
  Wallet,
  Wallet2,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useCurrentUser } from "@/hooks/use-current-user";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import type { SystemInvoiceDetailsManagementProps } from "@/lib/types/helper.type";

import { PageSkeleton } from "../layouts/page-skeleton";
import { StatusBadge } from "../layouts/page-kit";
import { StatTile } from "../helper-components/helper-components";

import {
  formatAmount,
  formatDate,
  formatLabel,
  safeFormatDate,
} from "@/lib/utils/helper-functions";
import PrintView from "./system-invoice-print-view";
import SystemInvoiceField from "./system-invoice-fileds";
import { useSystemInvoiceDetails } from "@/hooks/use-system-invoice-details";

function formatBillingPeriod(
  start: string | null | undefined,
  end: string | null | undefined,
): string {
  const formattedStart = safeFormatDate(start);
  const formattedEnd = safeFormatDate(end);

  if (start && end) {
    return `${formattedStart} – ${formattedEnd}`;
  }

  return start ? formattedStart : end ? formattedEnd : "—";
}

function toAmount(value: unknown): number {
  const amount = Number(value);

  return Number.isFinite(amount) ? amount : 0;
}

// --------------------------------------------------
// Main component
// --------------------------------------------------

export function SystemInvoiceDetailsManagement({
  invoiceId,
  companyName,
}: SystemInvoiceDetailsManagementProps) {
  const { invoice, loading, error, refresh } = useSystemInvoiceDetails(invoiceId);

  const user = useCurrentUser();

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (loading) {
    return <PageSkeleton />;
  }

  if (error || !invoice) {
    return (
      <div className="space-y-4">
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

  // --------------------------------------------------
  // Payment calculations
  // --------------------------------------------------

  const total = Math.max(toAmount(invoice.total), 0);

  const payments = invoice.payments ?? [];
  const items = invoice.items ?? [];

  const confirmedPaid = payments
    .filter((payment) => payment.status === "CONFIRMED")
    .reduce((sum, payment) => sum + Math.max(toAmount(payment.amount), 0), 0);

  const isSettled =
    invoice.status === "PAID" || (total > 0 && confirmedPaid >= total);

  const paidAmount = isSettled ? Math.max(confirmedPaid, total) : confirmedPaid;

  const balanceDue = isSettled ? 0 : Math.max(total - confirmedPaid, 0);

  const paidPercent =
    total > 0 ? Math.min((paidAmount / total) * 100, 100) : isSettled ? 100 : 0;

  const hasDiscount = toAmount(invoice.discount) > 0;

  const hasBillingPeriod =
    Boolean(invoice.billing_period_start) ||
    Boolean(invoice.billing_period_end);

  const heroAccent = isSettled ? "border-l-green-500" : "border-l-indigo-500";

  const progressColor = isSettled ? "bg-green-500" : "bg-indigo-600";

  const shopName = user?.shop?.name ?? "";

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <>
      <div className="space-y-6 print:hidden">
        {/* Header */}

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
                ` · ${formatBillingPeriod(
                  invoice.billing_period_start,
                  invoice.billing_period_end,
                )}`}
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

        {/* Payment summary */}

        <Card className={cn("overflow-hidden border-l-4", heroAccent)}>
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
                  ? `Paid in full${
                      invoice.paid_at
                        ? ` on ${safeFormatDate(invoice.paid_at)}`
                        : ""
                    } · No balance remaining`
                  : `Due ${safeFormatDate(invoice.due_at)}`}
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
                  className={cn(
                    "h-full rounded-full transition-all",
                    progressColor,
                  )}
                  style={{
                    width: `${paidPercent}%`,
                  }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick facts */}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            icon={<Receipt />}
            label="Invoice total"
            value={formatAmount(total, invoice.currency)}
          />

          <StatTile
            icon={<Wallet2 />}
            label="Paid so far"
            value={formatAmount(paidAmount, invoice.currency)}
            tone="success"
          />

          <StatTile
            icon={<CalendarDays />}
            label="Issued"
            value={safeFormatDate(invoice.issued_at)}
          />

          <StatTile
            icon={<CalendarClock />}
            label="Due"
            value={safeFormatDate(invoice.due_at)}
            tone={balanceDue > 0 ? "warning" : "neutral"}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main column */}

          <div className="space-y-6 lg:col-span-2">
            {/* Invoice items */}

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Items</CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">
                {items.length === 0 ? (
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
                        {items.map((item) => {
                          const quantity = toAmount(item.quantity);
                          const unitPrice = toAmount(item.unit_price);

                          const lineTotal =
                            item.line_total != null
                              ? toAmount(item.line_total)
                              : quantity * unitPrice;

                          return (
                            <TableRow key={item.id}>
                              <TableCell className="min-w-48">
                                <p className="font-medium">
                                  {item.description}
                                </p>

                                <p className="text-xs text-muted-foreground">
                                  {formatLabel(item.item_type)}
                                </p>
                              </TableCell>

                              <TableCell className="text-right tabular-nums">
                                {item.quantity}
                              </TableCell>

                              <TableCell className="whitespace-nowrap text-right tabular-nums">
                                {formatAmount(unitPrice, invoice.currency)}
                              </TableCell>

                              <TableCell className="whitespace-nowrap text-right font-medium tabular-nums">
                                {formatAmount(lineTotal, invoice.currency)}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}

                {/* Invoice totals */}

                <dl className="ml-auto w-full max-w-xs divide-y rounded-lg bg-muted/40 px-4 text-sm">
                  <SystemInvoiceField label="Subtotal">
                    <span className="tabular-nums">
                      {formatAmount(invoice.subtotal, invoice.currency)}
                    </span>
                  </SystemInvoiceField>

                  {hasDiscount && (
                    <SystemInvoiceField label="Discount">
                      <span className="tabular-nums">
                        −{formatAmount(invoice.discount, invoice.currency)}
                      </span>
                    </SystemInvoiceField>
                  )}

                  <SystemInvoiceField label="Total">
                    <span className="text-base font-semibold tabular-nums">
                      {formatAmount(total, invoice.currency)}
                    </span>
                  </SystemInvoiceField>
                </dl>
              </CardContent>
            </Card>

            {/* Payments */}

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Paymentss</CardTitle>
              </CardHeader>

              <CardContent>
                {payments.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No payments recorded yet.
                  </p>
                ) : (
                  <ol className="relative space-y-6 border-l pl-8">
                    {payments.map((payment) => (
                      <li key={payment.id} className="relative">
                        <span className="absolute -left-[3.0625rem] flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground ring-4 ring-card">
                          <CreditCard className="h-4 w-4" />
                        </span>

                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 space-y-1">
                            <p className="font-semibold tabular-nums">
                              {formatAmount(payment.amount, invoice.currency)}
                            </p>

                            <p className="text-sm text-muted-foreground">
                              {formatLabel(payment.payment_method)} ·{" "}
                              {safeFormatDate(payment.payment_date)}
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
                                Confirmed {safeFormatDate(payment.confirmed_at)}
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
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Side column */}

          <div className="space-y-6">
            {/* Invoice details */}

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Details</CardTitle>
              </CardHeader>

              <CardContent>
                <dl className="divide-y">
                  <SystemInvoiceField label="Type">
                    {formatLabel(invoice.invoice_type)}
                  </SystemInvoiceField>

                  <SystemInvoiceField label="Issued">
                    {safeFormatDate(invoice.issued_at)}
                  </SystemInvoiceField>

                  <SystemInvoiceField label="Due">
                    {safeFormatDate(invoice.due_at)}
                  </SystemInvoiceField>

                  <SystemInvoiceField label="Paid">
                    {safeFormatDate(invoice.paid_at)}
                  </SystemInvoiceField>

                  {hasBillingPeriod && (
                    <SystemInvoiceField label="Billing period">
                      {formatBillingPeriod(
                        invoice.billing_period_start,
                        invoice.billing_period_end,
                      )}
                    </SystemInvoiceField>
                  )}
                </dl>
              </CardContent>
            </Card>

            {/* Notes */}

            {(() => {
              const notes = (
                invoice as typeof invoice & { notes?: string | null }
              ).notes;

              return notes ? (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Notes</CardTitle>
                  </CardHeader>

                  <CardContent>
                    <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                      {notes}
                    </p>
                  </CardContent>
                </Card>
              ) : null;
            })()}
          </div>
        </div>
      </div>

      {/* Print view */}

      {mounted &&
        createPortal(
          <PrintView
            invoice={invoice}
            companyName={companyName}
            paidAmount={paidAmount}
            balanceDue={balanceDue}
            isSettled={isSettled}
            shopName={shopName}
          />,
          document.body,
        )}
    </>
  );
}
