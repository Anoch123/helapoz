
"use client";

type Tab = "active" | "archived";

interface InventoryLocationTab {
  id: Tab;
  label: string;
  count: number;
}

interface InventoryLocationTabsProps {
  tab: Tab;
  tabs: InventoryLocationTab[];
  onTabChange: (tab: Tab) => void;
}

export function InventoryLocationTabs({
  tab,
  tabs,
  onTabChange,
}: InventoryLocationTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Location status"
      className="inline-flex rounded-lg bg-muted p-1"
    >
      {tabs.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={tab === item.id}
          onClick={() => onTabChange(item.id)}
          className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
            tab === item.id
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {item.label}

          <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums">
            {item.count}
          </span>
        </button>
      ))}
    </div>
  );
}
