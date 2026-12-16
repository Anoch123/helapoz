
"use client";

import type { ReportTab } from "@/lib/types/helper.type";

interface ReportTabsProps {
  activeTab: ReportTab;
  balanceCount: number;
  movementCount: number;
  onTabChange: (tab: ReportTab) => void;
}

export function ReportTabs({
  activeTab,
  balanceCount,
  movementCount,
  onTabChange,
}: ReportTabsProps) {
  const tabs = [
    {
      id: "BALANCES" as const,
      label: "Stock balances",
      count: balanceCount,
    },
    {
      id: "MOVEMENTS" as const,
      label: "Movement history",
      count: movementCount,
    },
  ];

  return (
    <div
      role="tablist"
      aria-label="Report type"
      className="flex gap-1 border-b"
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={activeTab === tab.id}
          onClick={() => onTabChange(tab.id)}
          className={`-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-600 ${
            activeTab === tab.id
              ? "border-emerald-600 text-emerald-700 dark:text-emerald-400"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          {tab.label}

          <span
            className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
              activeTab === tab.id
                ? "bg-emerald-500/10"
                : "bg-muted"
            }`}
          >
            {tab.count}
          </span>
        </button>
      ))}
    </div>
  );
}
