"use client";

import { useStockAdjustmentDetail } from "@/hooks/use-stock-adjustments";

import { formatDate } from "@/lib/utils/helper-functions";

import { IconSVG } from "@/components/widgets/layouts/page-kit";
import { Can } from "../../auth/access-control";

type AdjustmentHook = ReturnType<typeof useStockAdjustmentDetail>;

type Adjustment = NonNullable<AdjustmentHook["adjustment"]>;
type Items = AdjustmentHook["items"];

type Props = {
  adjustment: Adjustment;
  items: Items;
  isDraft: boolean;
  submitting: boolean;
  onPost: () => void;
  onCancel: () => void;
};

const INVENTORY_ADJUSTMENT_PERMISSIONS = {
  VIEW: "inventory.adjustments.view",
  ADD: "inventory.adjustments.manage",
  POST: "inventory.adjustments.post",
  CANCEL: "inventory.adjustments.cancel",
} as const;

export default function AdjustmentSummarySidebar({
  adjustment,
  items,
  isDraft,
  submitting,
  onPost,
  onCancel,
}: Props) {
  const increases = items.filter((item) => Number(item.quantity_delta) > 0);

  const decreases = items.filter((item) => Number(item.quantity_delta) < 0);

  return (
    <aside className="space-y-4 lg:sticky lg:top-6">
      {/* Details */}
      <div className="rounded-xl border bg-card p-5">
        <h2 className="text-sm font-semibold">Details</h2>

        <dl className="mt-4 space-y-4 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Reason</dt>
            <dd className="mt-0.5 font-medium">{adjustment.reason}</dd>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <dt className="text-xs text-muted-foreground">Created</dt>
              <dd className="mt-0.5">{formatDate(adjustment.created_at)}</dd>
            </div>

            {adjustment.posted_at && (
              <div>
                <dt className="text-xs text-muted-foreground">Posted</dt>
                <dd className="mt-0.5">{formatDate(adjustment.posted_at)}</dd>
              </div>
            )}
          </div>

          {adjustment.notes && (
            <div>
              <dt className="text-xs text-muted-foreground">Notes</dt>
              <dd className="mt-0.5 whitespace-pre-wrap text-muted-foreground">
                {adjustment.notes}
              </dd>
            </div>
          )}
        </dl>

        {/* Statistics */}
        <div className="mt-5 grid grid-cols-3 gap-2 border-t pt-4 text-center">
          <div>
            <p className="text-xl font-semibold tabular-nums">{items.length}</p>
            <p className="text-xs text-muted-foreground">Items</p>
          </div>

          <div>
            <p className="text-xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
              {increases.length}
            </p>
            <p className="text-xs text-muted-foreground">Increases</p>
          </div>

          <div>
            <p className="text-xl font-semibold tabular-nums text-destructive">
              {decreases.length}
            </p>
            <p className="text-xs text-muted-foreground">Decreases</p>
          </div>
        </div>
      </div>

      {/* Draft actions */}
      {isDraft && (
        <div className="rounded-xl border bg-card p-5">
          <h2 className="text-sm font-semibold">Finish this adjustment</h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Posting applies the stock changes. A posted adjustment cannot be
            edited or cancelled.
          </p>

          <div className="mt-4 flex flex-col gap-2">
            <Can permissions={INVENTORY_ADJUSTMENT_PERMISSIONS.POST}>
              <button
                type="button"
                onClick={onPost}
                disabled={submitting || items.length === 0}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <IconSVG>
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </IconSVG>

                {submitting ? "Processing..." : "Post adjustment"}
              </button>

              {items.length === 0 && (
                <p className="text-center text-xs text-muted-foreground">
                  Add at least one item to post.
                </p>
              )}
            </Can>

            <Can permissions={INVENTORY_ADJUSTMENT_PERMISSIONS.CANCEL}>
              <button
                type="button"
                onClick={onCancel}
                disabled={submitting}
                className="inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel adjustment
              </button>
            </Can>
          </div>
        </div>
      )}
    </aside>
  );
}
