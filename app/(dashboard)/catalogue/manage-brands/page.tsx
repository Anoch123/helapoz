
import { Suspense } from "react";
import { connection } from "next/server";

import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";

import BrandManagement from "@/components/widgets/catalogue/brands/brand-management";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";
import { BASICSYSTEMDATA, HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

export const instant = false;

export const metadata = {
  title: `Product Brands | ${BASICSYSTEMDATA.appNameCapitalize}`,
  description: BASICSYSTEMDATA.appDescription,
};

async function ManageBrandContent() {
  await connection();

  await requireShopPermission(HELAPOZ_PERMISSIONS.PRODUCTS_BRANDS_VIEW);

  return <BrandManagement />;
}

export default function BrandManagementPage() {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <Panel>
            <LoadingState label="Loading brands..." />
          </Panel>
        </PageContainer>
      }
    >
      <ManageBrandContent />
    </Suspense>
  );
}
