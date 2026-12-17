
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

import { formatAmount, formatInvoiceType, safeFormatDate } from "@/lib/utils/helper-functions";
import { SystemInvoices } from "@/lib/types/helper.type";

type SystemInvoicesTableProps = {
  invoices: SystemInvoices[];
};

export function SystemInvoicesTable({ invoices }: SystemInvoicesTableProps) {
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
                {safeFormatDate(invoice.issued_at)}
              </TableCell>

              <TableCell>
                {safeFormatDate(invoice.due_at)}
              </TableCell>

              <TableCell className="text-right font-medium">
                {formatAmount(invoice.total, invoice.currency)}
              </TableCell>

              <TableCell>
                <StatusBadge status={invoice.status} />
              </TableCell>

              <TableCell className="pr-4 text-right">
                <Link
                  href={`/system-invoices/${invoice.id}`}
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
