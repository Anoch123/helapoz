"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { SlidersHorizontal } from "lucide-react";

import { useCurrentUser } from "@/hooks/use-current-user";
import {
  useStockTransfers,
  useStockTransferOptions,
} from "@/hooks/use-stock-transfers";

import {
  IconSVG,
  PageContainer,
  PageHeader,
} from "@/components/widgets/layouts/page-kit";

import { Can } from "@/components/widgets/auth/access-control";
import { PAGE_SIZE, primaryButton } from "@/lib/constants/helper-constants";
import { StockTransfersTable } from "@/components/widgets/inventory-management/inventory-transfers/stock-transfers-table";
import { CreateStockTransferDialog } from "@/components/models/create-stock-transfer-dialog";
import { StockTransferStatus } from "@/lib/types/helper.type";

const INVENTORY_TRANSFER_PERMISSIONS = {
  VIEW: "inventory.transfers.view",
  ADD: "inventory.transfers.add_product",
  CREATE: "inventory.transfers.create",
  SHIP: "inventory.transfers.ship",
  CANCEL: "inventory.transfers.cancel",
  RECEIVE: "inventory.transfers.receive",
} as const;

export default function StockTransferManagmentPage() {
  const currentUser = useCurrentUser();

  const activeLocation = currentUser.activeInventoryLocation ?? null;
  const activeLocationId = activeLocation?.id ?? "";

  /* =========================================================
     HOOKS
  ========================================================= */

  const {
    transfers,
    total,
    loading,
    submitting,
    fetchTransfers,
    createTransfer,
  } = useStockTransfers();

  const { locations, loading: optionsLoading } = useStockTransferOptions();

  /* =========================================================
     PAGE STATE
  ========================================================= */

  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");

  const [status, setStatus] = useState<StockTransferStatus | "">("");
  const [page, setPage] = useState(0);

  const [reloadKey, setReloadKey] = useState(0);
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  /* =========================================================
     FETCH REFERENCE
  ========================================================= */

  const fetchRef = useRef(fetchTransfers);

  useEffect(() => {
    fetchRef.current = fetchTransfers;
  }, [fetchTransfers]);

  /* =========================================================
     LOCATION CHANGE
  ========================================================= */

  useEffect(() => {
    setPage(0);
  }, [activeLocationId]);

  /* =========================================================
     FETCH TRANSFERS
  ========================================================= */

  useEffect(() => {
    if (!activeLocationId) return;

    void fetchRef.current({
      locationId: activeLocationId,
      status: status || undefined,
      search: activeSearch || undefined,
      limit: PAGE_SIZE,
      offset: page * PAGE_SIZE,
    });
  }, [activeLocationId, page, status, activeSearch, reloadKey]);

  /* =========================================================
     PAGE VALIDATION
  ========================================================= */

  useEffect(() => {
    if (!loading && page > totalPages - 1) {
      setPage(totalPages - 1);
    }
  }, [loading, page, totalPages]);

  /* =========================================================
     SEARCH
  ========================================================= */

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setActiveSearch(searchInput.trim());
    setPage(0);
  }

  function handleClearSearch() {
    setSearchInput("");
    setActiveSearch("");
    setPage(0);
  }

  /* =========================================================
     FILTERS
  ========================================================= */

  function handleStatusChange(value: string) {
    setStatus(value as StockTransferStatus | "");
    setPage(0);
  }

  /* =========================================================
     PAGINATION
  ========================================================= */

  function handlePageChange(nextPage: number) {
    if (nextPage < 0 || nextPage >= totalPages) return;

    setPage(nextPage);
  }

  /* =========================================================
     CREATE TRANSFER
  ========================================================= */

  async function handleCreateTransfer(input: {
    sourceLocationId: string;
    destinationLocationId: string;
    notes?: string | null;
  }) {
    const result = await createTransfer(input);

    if (result.success) {
      setPage(0);
      setActiveSearch("");
      setSearchInput("");
      setStatus("");
      setReloadKey((current) => current + 1);
    }

    return result;
  }

  /* =========================================================
     ACTIONS
  ========================================================= */

  const createButton = (
    <Can permissions={INVENTORY_TRANSFER_PERMISSIONS.ADD}>
      <button
        type="button"
        onClick={() => setShowCreateDialog(true)}
        disabled={!activeLocationId}
        className={primaryButton}
      >
        <IconSVG>
          <path d="M12 5v14M5 12h14" />
        </IconSVG>
        Create transfer
      </button>
    </Can>
  );

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <PageContainer>
      <PageHeader
        icon={SlidersHorizontal}
        title="Stock transfers"
        description="Move inventory between your shop's active locations."
        actions={createButton}
      />

      {/* SELECTED LOCATION */}
      {activeLocation ? (
        <section
          aria-label="Your selected location"
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-green-500 p-6 text-white shadow-lg ring-1 ring-emerald-400/40"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-white/10"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:22px_22px]"
          />

          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium ring-1 ring-white/25 backdrop-blur-md">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-lime-200 opacity-75 motion-reduce:animate-none" />
                  <span className="relative inline-flex size-2 rounded-full bg-lime-200" />
                </span>
                Currently selected
              </span>

              <h2 className="mt-3 truncate text-2xl font-semibold tracking-tight md:text-3xl">
                {activeLocation.name}
              </h2>

              <span className="mt-2 inline-block rounded-md bg-black/20 px-2 py-0.5 font-mono text-xs">
                {activeLocation.locationCode || "No code"}
              </span>
            </div>

            <p className="max-w-xs text-sm text-white/85">
              This page shows incoming and outgoing transfers involving this
              location.
            </p>
          </div>
        </section>
      ) : (
        <section className="flex items-start gap-4 rounded-2xl border border-dashed p-6">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <IconSVG className="size-5">
              <path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11Z" />
              <circle cx="12" cy="10" r="2.5" />
            </IconSVG>
          </div>

          <div>
            <p className="font-semibold">No location selected</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Select an active inventory location from the top bar before
              managing stock transfers.
            </p>
          </div>
        </section>
      )}

      {/* TRANSFERS TABLE */}
      <StockTransfersTable
        transfers={transfers}
        total={total}
        loading={loading}
        activeLocationId={activeLocationId}
        activeLocationName={activeLocation?.name ?? "this location"}
        searchInput={searchInput}
        activeSearch={activeSearch}
        status={status}
        page={page}
        onSearchInputChange={setSearchInput}
        onSearch={handleSearch}
        onClearSearch={handleClearSearch}
        onStatusChange={handleStatusChange}
        onPageChange={handlePageChange}
        onCreate={() => setShowCreateDialog(true)}
      />

      {/* CREATE TRANSFER DIALOG */}
      <CreateStockTransferDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        activeLocationId={activeLocationId}
        activeLocationName={activeLocation?.name ?? ""}
        locations={locations}
        loading={optionsLoading}
        submitting={submitting}
        onSubmit={handleCreateTransfer}
      />
    </PageContainer>
  );
}
