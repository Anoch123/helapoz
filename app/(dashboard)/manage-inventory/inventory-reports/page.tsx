import { Suspense } from "react";
import { connection } from "next/server";

import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { BASICSYSTEMDATA, HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import { StockReportsManagmentPage } from "@/components/widgets/inventory-management/inventory-reports/reports-management";

export const instant = false;

export const metadata = {
  title: `Inventory Reports | ${BASICSYSTEMDATA.appNameCapitalize}`,
  description: BASICSYSTEMDATA.appDescription,
};

async function ManageInventoryReportsContent() {
  await connection();

  await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_REPORTS_VIEW);

  return <StockReportsManagmentPage />;
}

export default function StockReportsPage() {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <Panel>
            <LoadingState label="Loading Inventory Reports..." />
          </Panel>
        </PageContainer>
      }
    >
      <ManageInventoryReportsContent />
    </Suspense>
  );
}