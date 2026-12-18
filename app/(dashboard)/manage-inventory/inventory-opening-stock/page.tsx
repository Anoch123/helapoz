
import { Suspense } from "react";
import { connection } from "next/server";

import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { BASICSYSTEMDATA, HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import StockOpeningStockManagmentPage from "@/components/widgets/inventory-management/opening-stock/opening-stock-management";

export const instant = false;

export const metadata = {
  title: `Inventory OpeningStock | ${BASICSYSTEMDATA.appNameCapitalize}`,
  description: BASICSYSTEMDATA.appDescription,
};

async function ManageInventoryOpeningStockContent() {
  await connection();

  await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_OPENING_VIEW);

  return <StockOpeningStockManagmentPage />;
}

export default function OpeningStockPage() {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <Panel>
            <LoadingState label="Loading Inventory OpeningStock..." />
          </Panel>
        </PageContainer>
      }
    >
      <ManageInventoryOpeningStockContent />
    </Suspense>
  );
}