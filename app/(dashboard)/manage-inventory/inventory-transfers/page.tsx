import { Suspense } from "react";
import { connection } from "next/server";

import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { BASICSYSTEMDATA, HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import StockTransferManagmentPage from "@/components/widgets/inventory-management/inventory-transfers/transfer-managment";

export const instant = false;

export const metadata = {
  title: `Inventory Transfer | ${BASICSYSTEMDATA.appNameCapitalize}`,
  description: BASICSYSTEMDATA.appDescription,
};

async function ManageInventoryTransferContent() {
  await connection();

  await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_TRANSFERS_VIEW);

  return <StockTransferManagmentPage />;
}

export default function StockTransferPage() {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <Panel>
            <LoadingState label="Loading Inventory Transfer..." />
          </Panel>
        </PageContainer>
      }
    >
      <ManageInventoryTransferContent />
    </Suspense>
  );
}
