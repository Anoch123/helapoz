import { Suspense } from "react";
import { connection } from "next/server";

import ManageProducts from "@/components/widgets/products/manage-products";
import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";

export const instant = false;

async function ManageProductsContent() {
  await connection();

  return <ManageProducts />;
}

export default function ManageProductsPage() {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <Panel>
            <LoadingState label="Loading products..." />
          </Panel>
        </PageContainer>
      }
    >
      <ManageProductsContent />
    </Suspense>
  );
}