import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";

import { InvoiceDetailsManagement } from "@/components/widgets/invoices/invoice-details-management";
import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { LoadingState, PageContainer } from "@/components/widgets/layouts/page-kit";

export const instant = false;

export const metadata: Metadata = {
  title: "Invoice Details",
  description: "View invoice details and payment history.",
};

interface InvoiceDetailsPageProps {
  params: Promise<{
    invoiceId: string;
  }>;
}

async function InvoiceDetailsContent({
  params,
}: InvoiceDetailsPageProps) {
  await connection();

  await requireShopPermission("invoices.view");

  const { invoiceId } = await params;

  return (
    <PageContainer>
      <InvoiceDetailsManagement invoiceId={invoiceId} />
    </PageContainer>
  );
}

export default function InvoiceDetailsPage(
  props: InvoiceDetailsPageProps,
) {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <LoadingState />
        </PageContainer>
      }
    >
      <InvoiceDetailsContent {...props} />
    </Suspense>
  );
}