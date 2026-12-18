
"use client";

import { PackageOpen, SlidersHorizontal } from "lucide-react";

import { useStockReceipt } from "@/hooks/use-stock-receipt";

import {
  PageContainer,
  PageHeader,
} from "@/components/widgets/layouts/page-kit";

import { PageSkeleton } from "@/components/widgets/layouts/page-skeleton";

import { StockReceiptForm } from "@/components/form/inventory-management/inventory-receipt/stock-receipt-form";

export default function StockReceiptsManagmentPage() {
  const {
    location,
    variants,
    loading,
    submitting,
    createReceipt,
  } = useStockReceipt();

  if (loading) {
    return <PageSkeleton />;
  }

  const availableVariants = variants.filter(
    (variant) => variant.canReceive,
  );

  return (
    <PageContainer>
      <PageHeader
        icon={SlidersHorizontal}
        title="Stock receipts"
        description="Record incoming stock at your active inventory location. Received quantities are added to what you already have."
      />

      {availableVariants.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <PackageOpen className="size-6" />
          </div>

          <p className="mt-4 font-medium">
            No products to receive yet
          </p>

          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Only products with purchasable units can be received. Add a
            purchase unit to a product and it will appear here.
          </p>
        </div>
      ) : (
        <StockReceiptForm
          location={location}
          variants={variants}
          submitting={submitting}
          createReceipt={createReceipt}
        />
      )}
    </PageContainer>
  );
}
