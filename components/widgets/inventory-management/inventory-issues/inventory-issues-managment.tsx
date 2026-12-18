
"use client";

import { useStockIssue } from "@/hooks/use-stock-issue";

import { PageSkeleton } from "@/components/widgets/layouts/page-skeleton";

import {
  IconSVG,
  PageContainer,
  PageHeader,
} from "@/components/widgets/layouts/page-kit";

import { SlidersHorizontal } from "lucide-react";

import StockIssueForm from "@/components/form/inventory-management/stock-issue/stock-issue-form";

export default function StockIssuesManagementPage() {
  const {
    location,
    variants,
    loading,
    submitting,
    confirmOpen,
    setConfirmOpen,
    handleSubmit: submitIssueForm,
    handleConfirm,
  } = useStockIssue();

  if (loading) {
    return <PageSkeleton />;
  }

  const hasAvailableVariants = variants.some((variant) => variant.canIssue);

  return (
    <PageContainer>
      <PageHeader
        icon={SlidersHorizontal}
        title="Stock issues"
        description="Record stock that leaves your active inventory location without a sale, such as damage, loss or samples."
      />

      {!hasAvailableVariants ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <IconSVG className="size-6">
              <path d="M21 8 12 3 3 8l9 5 9-5Z" />
              <path d="M3 8v8l9 5 9-5V8" />
              <path d="M12 13v8" />
            </IconSVG>
          </div>

          <p className="mt-4 font-medium">No products to issue yet</p>

          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Only products with sellable units can be issued. Add a sellable
            unit to a product and it will appear here.
          </p>
        </div>
      ) : (
        <StockIssueForm
          location={location}
          variants={variants}
          submitting={submitting}
          confirmOpen={confirmOpen}
          setConfirmOpen={setConfirmOpen}
          submitIssueForm={submitIssueForm}
          handleConfirm={handleConfirm}
        />
      )}
    </PageContainer>
  );
}
