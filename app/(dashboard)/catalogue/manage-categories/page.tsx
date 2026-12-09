import { Suspense } from "react";
import { connection } from "next/server";

import CategoryManagement from "@/components/widgets/catalogue/categories/category-management";
import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";
import { BASICSYSTEMDATA } from "@/lib/constants/helper-constants";

export const instant = false;

export const metadata = {
  title: `Product Categories | ${BASICSYSTEMDATA.appNameCapitalize}`,
  description: BASICSYSTEMDATA.appDescription,
};

async function ManageCategoryContent() {
  await connection();

  return <CategoryManagement />;
}

export default function CategoryManagementPage() {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <Panel>
            <LoadingState label="Loading categories..." />
          </Panel>
        </PageContainer>
      }
    >
      <ManageCategoryContent />
    </Suspense>
  );
}