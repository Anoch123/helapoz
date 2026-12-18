
import { Suspense } from "react";
import { connection } from "next/server";

import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { BASICSYSTEMDATA, HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import StockAdjustmentsManagement from "@/components/widgets/inventory-management/stock-adjustment/adjustment-management";

export const instant = false;

export const metadata = {
  title: `Inventory Adjustment | ${BASICSYSTEMDATA.appNameCapitalize}`,
  description: BASICSYSTEMDATA.appDescription,
};

async function ManageInventoryAdjustmentContent() {
  await connection();

  await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_ADJUSTMENTS_VIEW);

  return <StockAdjustmentsManagement />;
}

export default function StockAdjustmentsPage() {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <Panel>
            <LoadingState label="Loading Inventory Adjustment..." />
          </Panel>
        </PageContainer>
      }
    >
      <ManageInventoryAdjustmentContent />
    </Suspense>
  );
}









