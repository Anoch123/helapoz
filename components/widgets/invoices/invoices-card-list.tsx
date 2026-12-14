
import Link from "next/link";

import { ReceiptText } from "lucide-react";

import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/widgets/layouts/page-kit";

import type { Invoice } from "@/hooks/use-invoices";

type InvoicesCardListProps = {
  invoices: Invoice[];
};

function formatDate(value: string | null) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-LK", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatAmount(amount: number, currency: string) {
  return `${currency} ${Number(amount).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatInvoiceType(type: Invoice["invoice_type"]) {
  const labels: Record<Invoice["invoice_type"], string> = {
    SUBSCRIPTION: "Subscription",
    ADDITIONAL_USERS: "Additional Users",
    ADJUSTMENT: "Adjustment",
    ADD_ON_PURCHASE: "Add-on Purchase",
  };

  return labels[type];
}

export function InvoicesCardList({
  invoices,
}: InvoicesCardListProps) {
  return (
    <ul className="divide-y md:hidden">
      {invoices.map((invoice) => (
        <li key={invoice.id} className="space-y-3 p-4">
          <div className="flex items-start gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-md border bg-muted">
              <ReceiptText className="size-5 text-muted-foreground" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="break-all text-sm font-medium">
                  {invoice.invoice_number}
                </p>

                <StatusBadge status={invoice.status} />
              </div>

              <p className="mt-1 text-xs text-muted-foreground">
                {formatInvoiceType(invoice.invoice_type)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-md bg-muted/40 p-3">
            <div>
              <p className="text-xs text-muted-foreground">
                Issued Date
              </p>
              <p className="mt-1 text-sm font-medium">
                {formatDate(invoice.issued_at)}
              </p>
            </div>

            <div>
              <p className="text-xs text-muted-foreground">
                Due Date
              </p>
              <p className="mt-1 text-sm font-medium">
                {formatDate(invoice.due_at)}
              </p>
            </div>

            <div className="col-span-2 border-t pt-3">
              <p className="text-xs text-muted-foreground">
                Invoice Total
              </p>
              <p className="mt-1 text-base font-semibold">
                {formatAmount(invoice.total, invoice.currency)}
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <Button variant="outline" size="sm">
              <Link href={`/invoices/${invoice.id}`}>
                View Details
              </Link>
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
