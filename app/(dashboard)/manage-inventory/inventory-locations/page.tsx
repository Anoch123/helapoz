
import { Suspense } from "react";
import { connection } from "next/server";

import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { BASICSYSTEMDATA, HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import StockLocationsManagmentPage from "@/components/widgets/inventory-management/inventory-locations/location-managment";

export const instant = false;

export const metadata = {
  title: `Inventory Location | ${BASICSYSTEMDATA.appNameCapitalize}`,
  description: BASICSYSTEMDATA.appDescription,
};

async function ManageInventoryLocationsContent() {
  await connection();

  await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_LOCATIONS_VIEW);

  return <StockLocationsManagmentPage />;
}

export default function StockLocationsPage() {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <Panel>
            <LoadingState label="Loading Inventory Locations..." />
          </Panel>
        </PageContainer>
      }
    >
      <ManageInventoryLocationsContent />
    </Suspense>
  );
}