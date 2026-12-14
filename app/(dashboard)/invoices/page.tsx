
import { Suspense } from "react";
import { connection } from "next/server";

import { InvoicesManagement } from "@/components/widgets/invoices/invoices-management";
import { BASICSYSTEMDATA } from "@/lib/constants/helper-constants";
import { requireShopPermission } from "@/lib/services/require-shop-permission.service";

import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";

export const instant = false;

export const metadata = {
  title: `Invoices | ${BASICSYSTEMDATA.appNameCapitalize}`,
  description: BASICSYSTEMDATA.appDescription,
};

async function InvoicesContent() {
  await connection();

  await requireShopPermission("invoices.view");

  return <InvoicesManagement />;
}

export default function InvoicesPage() {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <Panel>
            <LoadingState label="Loading Invoices..." />
          </Panel>
        </PageContainer>
      }
    >
      <InvoicesContent />
    </Suspense>
  );
}
