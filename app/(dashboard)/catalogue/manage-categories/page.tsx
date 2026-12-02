import { Suspense } from "react";
import { connection } from "next/server";

import CategoryManagement from "@/components/widgets/catalogue/categories/category-management";
import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";

export const instant = false;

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