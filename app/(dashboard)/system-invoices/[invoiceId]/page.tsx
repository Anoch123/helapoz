import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";

import { SystemInvoiceDetailsManagement } from "@/components/widgets/system-invoices/system-invoice-details-management";
import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { LoadingState, PageContainer } from "@/components/widgets/layouts/page-kit";

export const instant = false;

export const metadata: Metadata = {
  title: "System Invoice Details",
  description: "View system invoice details and system payment history.",
};

interface SystemInvoiceDetailsPageProps {
  params: Promise<{
    invoiceId: string;
  }>;
}

async function SystemInvoiceDetailsContent({
  params,
}: SystemInvoiceDetailsPageProps) {
  await connection();

  await requireShopPermission("system.invoices.view");

  const { invoiceId } = await params;

  return (
    <PageContainer>
      <SystemInvoiceDetailsManagement invoiceId={invoiceId} />
    </PageContainer>
  );
}

export default function SystemInvoiceDetailsPage(
  props: SystemInvoiceDetailsPageProps,
) {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <LoadingState />
        </PageContainer>
      }
    >
      <SystemInvoiceDetailsContent {...props} />
    </Suspense>
  );
}