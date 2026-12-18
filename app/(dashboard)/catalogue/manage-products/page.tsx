
import { ProductsManagement } from "@/components/widgets/catalogue/products/products-management";
import { BASICSYSTEMDATA, HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

import { Suspense } from "react";
import { connection } from "next/server";

import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";
import { requireShopPermission } from "@/lib/services/require-shop-permission.service";

export const instant = false;

export const metadata = {
  title: `Products | ${BASICSYSTEMDATA.appNameCapitalize}`,
  description: BASICSYSTEMDATA.appDescription,
};

async function ManageProductsContent() {
  await connection();

  await requireShopPermission(HELAPOZ_PERMISSIONS.PRODUCTS_VIEW);

  return <ProductsManagement />;
}

export default function CatalogueProductsPage() {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <Panel>
            <LoadingState label="Loading Products..." />
          </Panel>
        </PageContainer>
      }
    >
      <ManageProductsContent />
    </Suspense>
  );
}