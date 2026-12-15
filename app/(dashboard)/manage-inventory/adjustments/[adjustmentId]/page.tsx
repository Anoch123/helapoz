"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import {
  useStockAdjustmentDetail,
  useStockAdjustmentOptions,
} from "@/hooks/use-stock-adjustments";

import {
  IconSVG,
  PageContainer,
} from "@/components/widgets/layouts/page-kit";

import AdjustmentItemsSection from "@/components/widgets/inventory-management/stock-adjustment/adjustment-items-section";
import AdjustmentSummarySidebar from "@/components/widgets/inventory-management/stock-adjustment/adjustment-summary-sidebar";
import AdjustmentConfirmDialog, {
  ConfirmState,
} from "@/components/models/adjustment-confirm-dialog";
import { getStatusClass } from "@/lib/utils/helper-functions";
import { PageSkeleton } from "@/components/widgets/layouts/page-skeleton";
import NotFound from "@/app/not-found";

export default function StockAdjustmentDetailPage() {
  const params = useParams<{ adjustmentId: string }>();
  const adjustmentId = params.adjustmentId;

  const {
    adjustment,
    items,
    loading,
    submitting,
    addItem,
    updateItem,
    removeItem,
    postAdjustment,
    cancelAdjustment,
  } = useStockAdjustmentDetail(adjustmentId);

  const {
    variants,
    loading: optionsLoading,
    error: optionsError,
  } = useStockAdjustmentOptions();

  const [confirm, setConfirm] = useState<ConfirmState>(null);

  const isDraft = adjustment?.status === "DRAFT";

  async function handleAddItem(input: {
    variantId: string;
    quantityDelta: string;
    notes: string | null;
  }) {
    return addItem(input);
  }

  async function handleUpdateItem(
    itemId: string,
    input: {
      quantityDelta: string;
      notes: string | null;
    },
  ) {
    return updateItem(itemId, input);
  }

  async function runConfirmedAction() {
    if (!confirm || submitting) return;

    try {
      if (confirm.kind === "remove") {
        await removeItem(confirm.itemId);
      } else if (confirm.kind === "post") {
        await postAdjustment();
      } else {
        await cancelAdjustment();
      }
    } finally {
      setConfirm(null);
    }
  }

  // Loading state
  if (loading) {
    return (
      <PageSkeleton />
    );
  }

  // Not found
  if (!adjustment) {
    return (
      <NotFound />
    );
  }

  return (
    <PageContainer>
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/manage-inventory/adjustments"
            className="inline-flex items-center gap-1 rounded text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <IconSVG className="size-3.5">
              <path d="m15 6-6 6 6 6" />
            </IconSVG>
            Stock adjustments
          </Link>

          <h1 className="mt-2 font-mono text-2xl font-semibold tracking-tight md:text-3xl">
            {adjustment.adjustment_number}
          </h1>

          <p className="mt-1.5 text-sm text-muted-foreground">
            {isDraft
              ? "Add the items to correct, then post the adjustment to update stock."
              : "Items and stock changes recorded for this adjustment."}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium capitalize ${getStatusClass(adjustment.status)}`}
        >
          <span
            className="size-1.5 rounded-full bg-current"
            aria-hidden="true"
          />
          {String(adjustment.status).toLowerCase()}
        </span>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        {/* Main column */}
        <div className="min-w-0 space-y-6">
          <AdjustmentItemsSection
            items={items}
            variants={variants}
            isDraft={!!isDraft}
            submitting={submitting}
            optionsLoading={optionsLoading}
            optionsError={optionsError}
            onAddItem={handleAddItem}
            onUpdateItem={handleUpdateItem}
            onRemoveItem={(itemId, name) =>
              setConfirm({ kind: "remove", itemId, name })
            }
          />
        </div>

        {/* Sidebar */}
        <AdjustmentSummarySidebar
          adjustment={adjustment}
          items={items}
          isDraft={!!isDraft}
          submitting={submitting}
          onPost={() => setConfirm({ kind: "post" })}
          onCancel={() => setConfirm({ kind: "cancel" })}
        />
      </div>

      {/* Confirmation dialog */}
      <AdjustmentConfirmDialog
        confirm={confirm}
        submitting={submitting}
        onOpenChange={(open) => {
          if (!open && !submitting) setConfirm(null);
        }}
        onConfirm={runConfirmedAction}
      />
    </PageContainer>
  );
}
