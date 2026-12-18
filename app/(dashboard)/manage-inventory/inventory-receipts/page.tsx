
import { Suspense } from "react";
import { connection } from "next/server";

import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { BASICSYSTEMDATA, HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import StockReceiptsManagmentPage from "@/components/widgets/inventory-management/inventory-receipt/receipts-managment";

export const instant = false;

export const metadata = {
  title: `Inventory Receipts | ${BASICSYSTEMDATA.appNameCapitalize}`,
  description: BASICSYSTEMDATA.appDescription,
};

async function ManageInventoryReceiptsContent() {
  await connection();

  await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_RECEIPTS_VIEW);

  return <StockReceiptsManagmentPage />;
}

export default function StockReceiptsPage() {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <Panel>
            <LoadingState label="Loading Inventory Receipts..." />
          </Panel>
        </PageContainer>
      }
    >
      <ManageInventoryReceiptsContent />
    </Suspense>
  );
}