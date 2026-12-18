import { Button } from "@/components/ui/button";

import { StockTransferProgress } from "./stock-transfer-progress";
import { IconSVG } from "../../layouts/page-kit";
import { emeraldButton, HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import { StockTransfer } from "@/lib/types/helper.type";
import { Can } from "../../auth/access-control";

type Props = {
  transfer: StockTransfer;
  activeLocation: {
    id: string;
    name: string;
    locationCode?: string | null;
  } | null;
  itemCount: number;
  canManageDraft: boolean;
  canReceive: boolean;
  loading: boolean;
  submitting: boolean;
  onShip: () => void;
  onReceive: () => void;
  onCancel: () => void;
  onRefresh: () => void;
};

export function StockTransferSidebar({
  transfer,
  activeLocation,
  itemCount,
  canManageDraft,
  canReceive,
  loading,
  submitting,
  onShip,
  onReceive,
  onCancel,
  onRefresh,
}: Props) {
  const isCompleted = transfer.status === "COMPLETED";
  const isCancelled = transfer.status === "CANCELLED";

  return (
    <aside className="space-y-4 lg:sticky lg:top-6">
      {activeLocation ? (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-green-500 p-5 text-white shadow-lg ring-1 ring-emerald-400/40">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-14 size-44 rounded-full bg-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:20px_20px]"
          />

          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium ring-1 ring-white/25 backdrop-blur-md">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-lime-200 opacity-75 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-lime-200" />
              </span>
              Currently selected
            </span>

            <p className="mt-3 truncate text-xl font-semibold tracking-tight">
              {activeLocation.name}
            </p>
            <span className="mt-2 inline-block rounded-md bg-black/20 px-2 py-0.5 font-mono text-xs">
              {activeLocation.locationCode || "No location code"}
            </span>

            <p className="mt-3 text-xs text-white/80">
              {activeLocation.id === transfer.source_location_id
                ? "You are working at the source of this transfer."
                : activeLocation.id === transfer.destination_location_id
                  ? "You are working at the destination of this transfer."
                  : "This location is not part of this transfer."}
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-3 rounded-2xl border border-dashed border-destructive/40 bg-destructive/5 p-5">
          <IconSVG className="mt-0.5 size-5 shrink-0 text-destructive">
            <path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11Z" />
            <circle cx="12" cy="10" r="2.5" />
          </IconSVG>
          <div>
            <p className="font-semibold text-destructive">
              No location selected
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Select a location from the top bar before managing this transfer.
            </p>
          </div>
        </div>
      )}

      <StockTransferProgress transfer={transfer} />

      <div className="rounded-xl border bg-card p-5">
        <h2 className="text-sm font-semibold">Actions</h2>

        <div className="mt-4 flex flex-col gap-2">
          {canManageDraft && (
            <>
              <Can
                permissions={
                  HELAPOZ_PERMISSIONS.INVENTORY_TRANSFERS_SHIP
                }
              >
                <Button
                  type="button"
                  onClick={onShip}
                  disabled={submitting || itemCount === 0}
                  className={emeraldButton}
                >
                  <IconSVG>
                    <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" />
                    <circle cx="7" cy="18" r="1.6" />
                    <circle cx="17" cy="18" r="1.6" />
                  </IconSVG>
                  {submitting ? "Processing..." : "Ship transfer"}
                </Button>
              </Can>

              {itemCount === 0 && (
                <p className="text-center text-xs text-muted-foreground">
                  Add at least one product to ship.
                </p>
              )}

              <Can
                permissions={
                  HELAPOZ_PERMISSIONS.INVENTORY_TRANSFERS_CANCEL
                }
              >
                <Button
                  type="button"
                  variant="ghost"
                  onClick={onCancel}
                  disabled={submitting}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  Cancel transfer
                </Button>
              </Can>
            </>
          )}

          {canReceive && (
            <Can
              permissions={HELAPOZ_PERMISSIONS.INVENTORY_TRANSFERS_RECEIVE}
            >
              <Button
                type="button"
                onClick={onReceive}
                disabled={submitting}
                className={emeraldButton}
              >
                <IconSVG>
                  <path d="M12 4v11m-5-5 5 5 5-5M5 20h14" />
                </IconSVG>
                {submitting ? "Processing..." : "Receive transfer"}
              </Button>
            </Can>
          )}

          {isCompleted && (
            <p className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
              This transfer has been completed.
            </p>
          )}

          {isCancelled && (
            <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
              This transfer has been cancelled.
            </p>
          )}

          {!canManageDraft && !canReceive && !isCompleted && !isCancelled && (
            <p className="text-sm text-muted-foreground">
              No actions are available from your selected location.
            </p>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={onRefresh}
            disabled={loading || submitting}
          >
            <IconSVG className={`size-4 ${loading ? "animate-spin" : ""}`}>
              <path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" />
            </IconSVG>
            Refresh
          </Button>
        </div>
      </div>
    </aside>
  );
}
