"use client";

import { BASICSYSTEMDATA } from "@/lib/constants/helper-constants";
import { SystemInvoice } from "@/lib/types/helper.type";

import {
  formatAmount,
  formatDate,
  formatLabel,
} from "@/lib/utils/helper-functions";

type PrintViewProps = {
  invoice: SystemInvoice;
  companyName?: string;
  paidAmount: number;
  balanceDue: number;
  isSettled: boolean;
  shopName: string;
};

const safeFormatDate = (date: string | null | undefined) => {
  return date ? formatDate(date) : "—";
};

function formatBillingPeriod(
  start: string | null | undefined,
  end: string | null | undefined,
): string {
  if (start && end) {
    return `${safeFormatDate(start)} – ${safeFormatDate(end)}`;
  }

  if (start) return safeFormatDate(start);
  if (end) return safeFormatDate(end);

  return "—";
}

function toAmount(value: unknown): number {
  const amount = Number(value);

  return Number.isFinite(amount) ? amount : 0;
}

export default function PrintView({
  invoice,
  companyName,
  paidAmount,
  balanceDue,
  isSettled,
  shopName,
}: PrintViewProps) {
  const currency = invoice.currency;

  const items = invoice.items ?? [];
  const payments = invoice.payments ?? [];

  const hasDiscount = toAmount(invoice.discount) > 0;

  return (
    <div
      id="invoice-print-root"
      className="bg-white p-0 text-[13px] leading-relaxed text-neutral-900"
    >
      <style>{`
        #invoice-print-root {
          display: none;
        }

        @media print {
          @page {
            size: A4;
            margin: 14mm;
          }

          html,
          body {
            background: #fff !important;
            margin: 0 !important;
            padding: 0 !important;
          }

          body > *:not(#invoice-print-root) {
            display: none !important;
          }

          #invoice-print-root {
            display: block !important;
            width: 100%;
            color: #171717 !important;
            background: #fff !important;
            font-size: 13px;
          }

          #invoice-print-root * {
            visibility: visible !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          tr,
          li {
            break-inside: avoid;
          }

          table {
            page-break-inside: auto;
          }

          thead {
            display: table-header-group;
          }

          tfoot {
            display: table-footer-group;
          }

          p {
            orphans: 2;
            widows: 2;
          }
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
          ["Issued", safeFormatDate(invoice.issued_at)],
          ["Due", safeFormatDate(invoice.due_at)],
          ["Paid", safeFormatDate(invoice.paid_at)],
          [
            "Billing period",
            formatBillingPeriod(
              invoice.billing_period_start,
              invoice.billing_period_end,
            ),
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
          {items.map((item) => {
            const quantity = toAmount(item.quantity);
            const unitPrice = toAmount(item.unit_price);

            const lineTotal =
              item.line_total != null
                ? toAmount(item.line_total)
                : quantity * unitPrice;

            return (
              <tr
                key={item.id}
                className="border-b border-neutral-200 align-top"
              >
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
                  {formatAmount(unitPrice, currency)}
                </td>

                <td className="whitespace-nowrap py-2.5 text-right tabular-nums">
                  {formatAmount(lineTotal, currency)}
                </td>
              </tr>
            );
          })}

          {items.length === 0 && (
            <tr>
              <td colSpan={4} className="py-6 text-center text-neutral-500">
                No invoice items.
              </td>
            </tr>
          )}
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
      {payments.length > 0 && (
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
              {payments.map((payment) => (
                <tr key={payment.id} className="border-b border-neutral-200">
                  <td className="py-1.5">
                    {safeFormatDate(payment.payment_date)}
                  </td>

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
      {/* Footer */}
      <p className="mt-10 border-t border-neutral-200 pt-3 text-xs text-neutral-500">
        Printed on {safeFormatDate(new Date().toISOString())}
      </p>
    </div>
  );
}
