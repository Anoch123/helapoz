
import { Suspense } from "react";
import { connection } from "next/server";

import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { BASICSYSTEMDATA, HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import StockIssuesManagmentPage from "@/components/widgets/inventory-management/inventory-issues/inventory-issues-managment";

export const instant = false;

export const metadata = {
  title: `Inventory Issues | ${BASICSYSTEMDATA.appNameCapitalize}`,
  description: BASICSYSTEMDATA.appDescription,
};

async function ManageInventoryIssuesContent() {
  await connection();

  await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_ISSUE_VIEW);

  return <StockIssuesManagmentPage />;
}

export default function StockIssuesPage() {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <Panel>
            <LoadingState label="Loading Inventory Issues..." />
          </Panel>
        </PageContainer>
      }
    >
      <ManageInventoryIssuesContent />
    </Suspense>
  );
}