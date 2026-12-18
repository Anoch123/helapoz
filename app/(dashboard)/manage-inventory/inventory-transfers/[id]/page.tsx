import { Suspense } from "react";
import { connection } from "next/server";

import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { BASICSYSTEMDATA, HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import StockTransferDetailedManagmentPage from "@/components/widgets/inventory-management/inventory-transfers/transfer-detailed-managment";

export const instant = false;

export const metadata = {
  title: `Inventory Transfer | ${BASICSYSTEMDATA.appNameCapitalize}`,
  description: BASICSYSTEMDATA.appDescription,
};

async function ManageInventoryTransferDetailedContent() {
  await connection();

  await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_TRANSFERS_VIEW);

  return <StockTransferDetailedManagmentPage />;
}

export default function StockTransferDetailedPage() {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <Panel>
            <LoadingState label="Loading Inventory TransferDetailed..." />
          </Panel>
        </PageContainer>
      }
    >
      <ManageInventoryTransferDetailedContent />
    </Suspense>
  );
}