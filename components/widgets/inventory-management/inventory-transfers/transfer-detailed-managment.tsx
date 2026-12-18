"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import {
  ConfirmTransferActionDialog,
  type TransferConfirmationAction,
} from "@/components/models/confirm-transfer-action-dialog";

import { useCurrentUser } from "@/hooks/use-current-user";
import {
  useStockTransferDetail,
  useStockTransferOptions,
} from "@/hooks/use-stock-transfers";
import { Banner, IconSVG, PageContainer } from "@/components/widgets/layouts/page-kit";
import { StockTransferRoute } from "@/components/widgets/inventory-management/inventory-transfers/stock-transfer-route";
import { StockTransferItemsTable } from "@/components/widgets/inventory-management/inventory-transfers/stock-transfer-items-table";
import { StockTransferSidebar } from "@/components/widgets/inventory-management/inventory-transfers/stock-transfer-sidebar";
import { AddTransferProductSection } from "@/components/widgets/inventory-management/inventory-transfers/add-transfer-production-section";
import { PageSkeleton } from "../../layouts/page-skeleton";
import { StockTransferStatus } from "@/lib/types/helper.type";

const statusClass: Record<StockTransferStatus, string> = {
  DRAFT: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  IN_TRANSIT: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  COMPLETED: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  CANCELLED: "bg-muted text-muted-foreground",
};

export default function StockTransferDetailedManagmentPage() {
  const { id } = useParams<{ id: string }>();

  const activeLocation = useCurrentUser().activeInventoryLocation ?? null;
  const activeLocationId = activeLocation?.id ?? "";

  const {
    transfer,
    items,
    loading,
    submitting,
    fetchTransfer,
    addItem,
    updateItem,
    removeItem,
    shipTransfer,
    receiveTransfer,
    cancelTransfer,
  } = useStockTransferDetail(id);

  const { variants, loading: optionsLoading } = useStockTransferOptions();

  const [confirmation, setConfirmation] = useState<{
    action: TransferConfirmationAction;
    itemId?: string;
    itemName?: string;
  } | null>(null);

  async function handleConfirmAction() {
    if (!confirmation) return;

    let result: { success: boolean } | undefined;

    switch (confirmation.action) {
      case "REMOVE":
        if (confirmation.itemId) {
          result = await removeItem(confirmation.itemId);
        }
        break;
      case "SHIP":
        result = await shipTransfer();
        break;
      case "RECEIVE":
        result = await receiveTransfer();
        break;
      case "CANCEL":
        result = await cancelTransfer();
        break;
    }

    if (result?.success) setConfirmation(null);
  }

  if (loading && !transfer) {
    return (
      <PageSkeleton />
    );
  }

  if (!transfer) {
    return (
      <div className="mx-auto w-full max-w-6xl p-4 md:p-8">
        <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <IconSVG className="size-6">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v5M12 16.5v.01" />
            </IconSVG>
          </div>
          <p className="mt-4 font-medium">Transfer not found</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            It may have been removed, or the link is incorrect.
          </p>
          <Link
            href="/manage-inventory/inventory-transfers"
            className="mt-5 inline-flex rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Back to stock transfers
          </Link>
        </div>
      </div>
    );
  }

  const isDraft = transfer.status === "DRAFT";
  const isInTransit = transfer.status === "IN_TRANSIT";
  const isSource = activeLocationId === transfer.source_location_id;
  const isDestination = activeLocationId === transfer.destination_location_id;
  const canManageDraft = isDraft && isSource;
  const canReceive = isInTransit && isDestination;
  const destinationName =
    transfer.destinationLocation?.name ?? "the destination location";

  return (
    <PageContainer>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/manage-inventory/inventory-transfers"
            className="inline-flex items-center gap-1 rounded text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <IconSVG className="size-3.5">
              <path d="m15 6-6 6 6 6" />
            </IconSVG>
            Stock transfers
          </Link>

          <h1 className="mt-2 font-mono text-2xl font-semibold tracking-tight md:text-3xl">
            {transfer.transfer_number}
          </h1>

          <p className="mt-1.5 text-sm text-muted-foreground">
            Move stock from one inventory location to another.
          </p>
        </div>

        <span
          className={`inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-sm font-medium capitalize ${statusClass[transfer.status]}`}
        >
          <span
            className="size-1.5 rounded-full bg-current"
            aria-hidden="true"
          />
          {transfer.status.replaceAll("_", " ").toLowerCase()}
        </span>
      </header>

      {isDraft && !isSource && (
        <Banner tone="error">
          <p className="font-semibold">
            This draft belongs to another source location.
          </p>
          <p className="mt-1">
            The source is{" "}
            <strong>{transfer.sourceLocation?.name ?? "Unavailable"}</strong>.
            Switch your active inventory location to it to add products, edit
            quantities, ship, or cancel this transfer.
          </p>
        </Banner>
      )}

      {isInTransit && !isDestination && (
        <Banner tone="error">
          <p className="font-semibold">
            This transfer is waiting to be received at its destination.
          </p>
          <p className="mt-1">
            Switch your active inventory location to{" "}
            <strong>{destinationName}</strong> using the top-bar location
            selector to receive this stock.
          </p>
        </Banner>
      )}

      {canReceive && (
        <Banner tone="success">
          <p className="font-semibold">Destination location selected.</p>
          <p className="mt-1">
            You can confirm receipt when the stock physically arrives.
          </p>
        </Banner>
      )}

      <StockTransferRoute
        transfer={transfer}
        activeLocationId={activeLocationId}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-6">
          <StockTransferItemsTable
            items={items}
            canManageDraft={canManageDraft}
            submitting={submitting}
            onUpdate={updateItem}
            onRemove={(itemId, itemName) =>
              setConfirmation({ action: "REMOVE", itemId, itemName })
            }
          />

          {canManageDraft && (
            <AddTransferProductSection
              variants={variants}
              addedVariantIds={items.map((item) => item.variant_id)}
              loading={optionsLoading}
              submitting={submitting}
              onSubmit={addItem}
            />
          )}
        </div>

        <StockTransferSidebar
          transfer={transfer}
          activeLocation={activeLocation}
          itemCount={items.length}
          canManageDraft={canManageDraft}
          canReceive={canReceive}
          loading={loading}
          submitting={submitting}
          onShip={() => setConfirmation({ action: "SHIP" })}
          onReceive={() => setConfirmation({ action: "RECEIVE" })}
          onCancel={() => setConfirmation({ action: "CANCEL" })}
          onRefresh={() => void fetchTransfer()}
        />
      </div>

      <ConfirmTransferActionDialog
        open={confirmation !== null}
        action={confirmation?.action ?? null}
        itemName={confirmation?.itemName}
        submitting={submitting}
        onOpenChange={(open) => {
          if (!open) setConfirmation(null);
        }}
        onConfirm={() => void handleConfirmAction()}
      />
    </PageContainer>
  );
}