
"use client";

import { SlidersHorizontal } from "lucide-react";

import { useOpeningStock } from "@/hooks/use-opening-stock";

import {
  PageContainer,
  PageHeader,
} from "@/components/widgets/layouts/page-kit";

import { PageSkeleton } from "@/components/widgets/layouts/page-skeleton";

import { OpeningStockForm } from "@/components/form/inventory-management/opening-stock/opening-stock-form";

export default function StockOpeningStockManagmentPage() {
  const {
    location,
    variants,
    isLoading,
    isSubmitting,
    createOpeningStock,
  } = useOpeningStock();

  if (isLoading) {
    return <PageSkeleton />;
  }

  return (
    <PageContainer>
      <PageHeader
        icon={SlidersHorizontal}
        title="Opening stock"
        description="Record the physical quantity you already have on hand for a product before you start tracking sales and purchases."
      />

      <OpeningStockForm
        location={location}
        variants={variants}
        isSubmitting={isSubmitting}
        createOpeningStock={createOpeningStock}
      />
    </PageContainer>
  );
}
