"use client";

import { useState } from "react";

import { useStockAdjustments } from "@/hooks/use-stock-adjustments";

import { PAGE_SIZE } from "@/lib/constants/helper-constants";

import {
  IconSVG,
  PageContainer,
  PageHeader,
} from "@/components/widgets/layouts/page-kit";

import StockAdjustmentsList from "@/components/widgets/inventory-management/stock-adjustment/stock-adjustments-list";
import CreateStockAdjustmentDialog from "@/components/models/inventory-adjustment-modal";
import { Can } from "@/components/widgets/auth/access-control";
import { SlidersHorizontal } from "lucide-react";
import { StockAdjustmentStatus } from "@/lib/types/helper.type";

const INVENTORY_ADJUSTMENT_PERMISSIONS = {
  VIEW: "inventory.adjustments.view",
  ADD: "inventory.adjustments.manage",
  POST: "inventory.adjustments.post",
  CANCEL: "inventory.adjustments.cancel",
} as const;

export default function StockAdjustmentsManagement() {
  const {
    adjustments,
    total,
    loading,
    submitting,
    fetchAdjustments,
    createAdjustment,
  } = useStockAdjustments();

  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [status, setStatus] = useState<StockAdjustmentStatus | "">("");
  const [page, setPage] = useState(0);

  const [showCreateForm, setShowCreateForm] = useState(false);

  async function loadAdjustments(
    nextPage: number,
    nextStatus: StockAdjustmentStatus | "",
    nextSearch: string,
  ) {
    await fetchAdjustments({
      status: nextStatus || undefined,
      search: nextSearch.trim() || undefined,
      limit: PAGE_SIZE,
      offset: nextPage * PAGE_SIZE,
    });
  }

  async function handleSearch(value: string) {
    setSearchInput(value);
    setActiveSearch(value.trim());
    setPage(0);

    await loadAdjustments(0, status, value);
  }

  async function handleClearSearch() {
    setSearchInput("");
    setActiveSearch("");
    setPage(0);

    await loadAdjustments(0, status, "");
  }

  async function handleStatusChange(value: StockAdjustmentStatus | "") {
    setStatus(value);
    setPage(0);

    await loadAdjustments(0, value, activeSearch);
  }

  async function handlePageChange(nextPage: number) {
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    if (nextPage < 0 || nextPage >= totalPages) return;

    setPage(nextPage);

    await loadAdjustments(nextPage, status, activeSearch);
  }

  async function handleCreate(input: {
    reason: string;
    notes: string | null;
  }): Promise<boolean> {
    const result = await createAdjustment(input);

    if (!result.success) return false;

    setPage(0);

    await loadAdjustments(0, status, activeSearch);

    return true;
  }

  const addButton = (
    <Can permissions={INVENTORY_ADJUSTMENT_PERMISSIONS.ADD}>
      <button
        type="button"
        onClick={() => setShowCreateForm(true)}
        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700"
      >
        <IconSVG>
          <path d="M12 5v14M5 12h14" />
        </IconSVG>
        New adjustment
      </button>
    </Can>
  );

  return (
    <PageContainer>
      <PageHeader
        icon={SlidersHorizontal}
        title="Stock adjustments"
        description="Correct inventory levels. Drafts change nothing until you post them."
        actions={addButton}
      />

      <StockAdjustmentsList
        adjustments={adjustments}
        total={total}
        loading={loading}
        searchInput={searchInput}
        activeSearch={activeSearch}
        status={status}
        page={page}
        onCreateClick={() => setShowCreateForm(true)}
        onSearch={handleSearch}
        onClearSearch={handleClearSearch}
        onStatusChange={handleStatusChange}
        onPageChange={handlePageChange}
        onSearchInputChange={setSearchInput}
      />

      <Can permissions={INVENTORY_ADJUSTMENT_PERMISSIONS.ADD}>
        <CreateStockAdjustmentDialog
          open={showCreateForm}
          submitting={submitting}
          onOpenChange={setShowCreateForm}
          onCreate={handleCreate}
        />
      </Can>
    </PageContainer>
  );
}
