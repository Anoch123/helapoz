
import { Suspense } from "react";
import { connection } from "next/server";

import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { BASICSYSTEMDATA, HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import StockAdjustmentDetailedManagement from "@/components/widgets/inventory-management/stock-adjustment/adjustment-detailed-managment";

export const instant = false;

export const metadata = {
  title: `Inventory Adjustment Details | ${BASICSYSTEMDATA.appNameCapitalize}`,
  description: BASICSYSTEMDATA.appDescription,
};

async function ManageInventoryAdjustmentDetailedContent() {
  await connection();

  await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_ADJUSTMENTS_VIEW);

  return <StockAdjustmentDetailedManagement />;
}

export default function StockAdjustmentDetailedPage() {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <Panel>
            <LoadingState label="Loading Inventory Adjustment Detailed..." />
          </Panel>
        </PageContainer>
      }
    >
      <ManageInventoryAdjustmentDetailedContent />
    </Suspense>
  );
}
