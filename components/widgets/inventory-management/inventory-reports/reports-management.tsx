
"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import type { ReportTab } from "@/lib/types/helper.type";

import { useInventoryReports } from "@/hooks/use-inventory-reports";
import type {
  StockBalanceRow,
  StockMovementRow,
} from "@/hooks/use-inventory-reports";

import { ReportTabs } from "@/components/widgets/inventory-management/inventory-reports/inventory-report-tabs";
import { StockBalancesSection } from "@/components/widgets/inventory-management/inventory-reports/stock-balances-section";
import { StockMovementsSection } from "@/components/widgets/inventory-management/inventory-reports/stock-movements-section";

import { BalanceDetailsModal } from "@/components/models/balance-details-modal";
import { MovementDetailsModal } from "@/components/models/movement-details-modal";

export function StockReportsManagmentPage() {
  const [activeTab, setActiveTab] = useState<ReportTab>("BALANCES");

  const [selectedBalance, setSelectedBalance] =
    useState<StockBalanceRow | null>(null);

  const [selectedMovement, setSelectedMovement] =
    useState<StockMovementRow | null>(null);

  const {
    options,

    balances,
    balancePagination,
    balanceFilters,
    updateBalanceFilters,
    loadingBalances,

    movements,
    movementPagination,
    movementFilters,
    updateMovementFilters,
    loadingMovements,

    loadingOptions,
    refreshAll,
  } = useInventoryReports();

  // Validate movement report date range.
  const invalidDateRange =
    Boolean(movementFilters.fromDate) &&
    Boolean(movementFilters.toDate) &&
    movementFilters.fromDate > movementFilters.toDate;

  useEffect(() => {
    if (!invalidDateRange) return;

    toast.warning("Invalid date range", {
      description: "The From date cannot be later than the To date.",
    });
  }, [invalidDateRange]);

  // Open movement history for the selected product variant.
  const handleViewMovements = (balance: StockBalanceRow) => {
    updateMovementFilters({
      variantId: balance.variant?.id ?? "",
      search: "",
      page: 1,
    });

    setSelectedBalance(null);
    setActiveTab("MOVEMENTS");
  };

  // Refresh report data.
  const handleRefresh = () => {
    void refreshAll();
  };

  const isRefreshing =
    loadingOptions || loadingBalances || loadingMovements;

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Inventory Reports
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            View stock balances and track inventory movements across your
            locations.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-50"
        >
          <RefreshCw
            className={`size-4 ${
              isRefreshing ? "animate-spin" : ""
            }`}
          />
          Refresh
        </button>
      </div>

      {/* Report tabs */}
      <ReportTabs
        activeTab={activeTab}
        balanceCount={balancePagination.total}
        movementCount={movementPagination.total}
        onTabChange={setActiveTab}
      />

      {/* Report sections */}
      {activeTab === "BALANCES" ? (
        <StockBalancesSection
          options={options}
          rows={balances}
          filters={balanceFilters}
          pagination={balancePagination}
          loading={loadingBalances}
          loadingOptions={loadingOptions}
          onUpdateFilters={updateBalanceFilters}
          onSelectRow={setSelectedBalance}
        />
      ) : (
        <StockMovementsSection
          options={options}
          rows={movements}
          filters={movementFilters}
          pagination={movementPagination}
          loading={loadingMovements}
          loadingOptions={loadingOptions}
          onUpdateFilters={updateMovementFilters}
          onSelectRow={setSelectedMovement}
        />
      )}

      {/* Balance details modal */}
      {selectedBalance && (
        <BalanceDetailsModal
          row={selectedBalance}
          onClose={() => setSelectedBalance(null)}
          onViewMovements={() => handleViewMovements(selectedBalance)}
        />
      )}

      {/* Movement details modal */}
      {selectedMovement && (
        <MovementDetailsModal
          row={selectedMovement}
          onClose={() => setSelectedMovement(null)}
        />
      )}
    </div>
  );
}
