
import Link from "next/link";

import { ReceiptText } from "lucide-react";

import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/widgets/layouts/page-kit";

import { formatAmount, formatInvoiceType, safeFormatDate } from "@/lib/utils/helper-functions";
import { SystemInvoices } from "@/lib/types/helper.type";

type SystemInvoicesCardListProps = {
  invoices: SystemInvoices[];
};

export function SystemInvoicesCardList({
  invoices,
}: SystemInvoicesCardListProps) {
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
                {safeFormatDate(invoice.issued_at)}
              </p>
            </div>

            <div>
              <p className="text-xs text-muted-foreground">
                Due Date
              </p>
              <p className="mt-1 text-sm font-medium">
                {safeFormatDate(invoice.due_at)}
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
              <Link href={`/system-invoices/${invoice.id}`}>
                View Details
              </Link>
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
