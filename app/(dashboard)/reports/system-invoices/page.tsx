
import { Suspense } from "react";
import { connection } from "next/server";

import { BASICSYSTEMDATA } from "@/lib/constants/helper-constants";
import { requireShopPermission } from "@/lib/services/require-shop-permission.service";

import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";
import { SystemInvoicesManagement } from "@/components/widgets/system-invoices/system-invoices-management";

export const instant = false;

export const metadata = {
  title: `System Invoices | ${BASICSYSTEMDATA.appNameCapitalize}`,
  description: BASICSYSTEMDATA.appDescription,
};

async function SystemInvoicesContent() {
  await connection();

  await requireShopPermission("system.invoices.view");

  return <SystemInvoicesManagement />;
}

export default function SystemInvoicesPage() {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <Panel>
            <LoadingState label="Loading System Invoices..." />
          </Panel>
        </PageContainer>
      }
    >
      <SystemInvoicesContent />
    </Suspense>
  );
}
