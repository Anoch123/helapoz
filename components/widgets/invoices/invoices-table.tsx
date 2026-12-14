
import Link from "next/link";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { StatusBadge } from "@/components/widgets/layouts/page-kit";

import type { Invoice } from "@/hooks/use-invoices";

type InvoicesTableProps = {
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

export function InvoicesTable({ invoices }: InvoicesTableProps) {
  return (
    <div className="hidden md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Invoice</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Issued Date</TableHead>
            <TableHead>Due Date</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="pr-4 text-right">Action</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {invoices.map((invoice) => (
            <TableRow key={invoice.id}>
              <TableCell className="pl-4">
                <p className="font-medium">
                  {invoice.invoice_number}
                </p>
              </TableCell>

              <TableCell>
                {formatInvoiceType(invoice.invoice_type)}
              </TableCell>

              <TableCell>
                {formatDate(invoice.issued_at)}
              </TableCell>

              <TableCell>
                {formatDate(invoice.due_at)}
              </TableCell>

              <TableCell className="text-right font-medium">
                {formatAmount(invoice.total, invoice.currency)}
              </TableCell>

              <TableCell>
                <StatusBadge status={invoice.status} />
              </TableCell>

              <TableCell className="pr-4 text-right">
                <Link
                  href={`/invoices/${invoice.id}`}
                  className="inline-flex h-8 items-center justify-center rounded-md border border-input bg-background px-3 text-sm font-medium shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  View Details
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
