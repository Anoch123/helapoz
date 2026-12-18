"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  Loader2,
  Lock,
  RotateCcw,
  Save,
  ShieldCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DetailLayout,
  EmptyState,
  InfoRow,
  LoadingState,
  PageContainer,
  PageHeader,
  Panel,
  ProgressRing,
  SearchField,
} from "@/components/widgets/layouts/page-kit";
import { cn } from "@/lib/utils";
import { useShopUserPermissions } from "@/hooks/useShopUserPermissions";
import { Can } from "../auth/access-control";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

type StaffPermissionsProps = {
  membershipId: string;
  staffName?: string;
};

type Filter = "all" | "selected" | "unselected";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "selected", label: "On" },
  { value: "unselected", label: "Off" },
];

function formatCategory(category: string) {
  return category
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

/* Visual-only switch. The whole row is the real control (role="switch"),
   so the tap target is the full row, not a tiny toggle. */
function SwitchVisual({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors",
        checked ? "bg-primary" : "bg-muted-foreground/30",
      )}
    >
      <span
        className={cn(
          "absolute left-0.5 flex size-6 items-center justify-center rounded-full bg-background shadow transition-transform",
          checked && "translate-x-5",
        )}
      >
        {checked && <Check className="size-3.5 text-primary" />}
      </span>
    </span>
  );
}

export default function StaffPermissions({
  membershipId,
  staffName,
}: StaffPermissionsProps) {
  const {
    availablePermissions,
    selectedPermissions,
    isLoading,
    isSaving,
    togglePermission,
    toggleCategory,
    savePermissions,
  } = useShopUserPermissions(membershipId);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  /* ---- dirty tracking: baseline = last loaded / last saved selection ---- */
  const [baseline, setBaseline] = useState<string[] | null>(null);

  useEffect(() => {
    if (!isLoading && baseline === null) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setBaseline([...selectedPermissions]);
    }
  }, [isLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedSet = useMemo(
    () => new Set(selectedPermissions),
    [selectedPermissions],
  );

  const changedCount = useMemo(() => {
    if (!baseline) return 0;
    const base = new Set(baseline);
    let n = 0;
    base.forEach((k) => {
      if (!selectedSet.has(k)) n++;
    });
    selectedSet.forEach((k) => {
      if (!base.has(k)) n++;
    });
    return n;
  }, [baseline, selectedSet]);

  const isDirty = changedCount > 0;

  const resetChanges = () => {
    if (!baseline) return;
    const target = new Set(baseline);
    availablePermissions.forEach((p) => {
      if (target.has(p.permission_key) !== selectedSet.has(p.permission_key)) {
        togglePermission(p.permission_key);
      }
    });
  };

  const handleSave = async () => {
    try {
      await savePermissions();
      setBaseline([...selectedPermissions]);
    } catch {
      /* keep baseline so the unsaved state stays visible on failure */
    }
  };

  /* ---- grouping + filtering ---- */
  const q = query.trim().toLowerCase();
  const isFiltering = q.length > 0 || filter !== "all";

  const groupedPermissions = useMemo(() => {
    const filtered = availablePermissions.filter((p) => {
      if (filter === "selected" && !selectedSet.has(p.permission_key))
        return false;
      if (filter === "unselected" && selectedSet.has(p.permission_key))
        return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.permission_key.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });

    return filtered.reduce<Record<string, typeof availablePermissions>>(
      (groups, permission) => {
        (groups[permission.category] ??= []).push(permission);
        return groups;
      },
      {},
    );
  }, [availablePermissions, selectedSet, q, filter]);

  const categories = Object.entries(groupedPermissions);
  const selectedCount = selectedPermissions.length;
  const total = availablePermissions.length;
  const allCollapsed =
    categories.length > 0 && categories.every(([c]) => collapsed.has(c));

  const toggleCollapsed = (category: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });

  const toggleAllSections = () =>
    setCollapsed(allCollapsed ? new Set() : new Set(categories.map(([c]) => c)));

  /* ---- states ---- */
  if (isLoading) {
    return (
      <PageContainer>
        <Panel>
          <LoadingState label="Loading permissions..." />
        </Panel>
      </PageContainer>
    );
  }

  const description = staffName
    ? `Manage what ${staffName} can access in your shop.`
    : "Manage which features this Shop User can access.";

  return (
    <PageContainer>
      {/* extra space at the bottom so the mobile save bar never covers content */}
      <div className={cn(isDirty && "pb-28 lg:pb-0")}>
        <PageHeader
          backHref={`/manage-staff/${membershipId}`}
          backLabel="Back to Staff"
          icon={ShieldCheck}
          title="Permission Management"
          description={description}
        />

        {/* Compact summary for phones/tablets */}
        <div className="mb-4 flex items-center gap-3 rounded-2xl border bg-card p-3 lg:hidden mt-6">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold tabular-nums">
              {selectedCount} of {total} enabled
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{
                  width: `${total ? (selectedCount / total) * 100 : 0}%`,
                }}
              />
            </div>
          </div>
          {isDirty && (
            <span className="shrink-0 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-600 dark:text-amber-400">
              {changedCount} unsaved
            </span>
          )}
        </div>

        <DetailLayout
          aside={
            /* Full summary panel: desktop only */
            <div className="hidden lg:block">
              <Panel
                className="lg:sticky lg:top-6"
                title="Summary"
                description={staffName ?? "Shop User"}
                padded
              >
                <div className="space-y-5">
                  <div className="flex justify-center">
                    <ProgressRing value={selectedCount} total={total} />
                  </div>

                  <div className="space-y-2">
                    <InfoRow label="Selected" value={selectedCount} />
                    <InfoRow label="Available" value={total} />
                    <InfoRow
                      label="Status"
                      value={
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-xs",
                            isDirty
                              ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          {isDirty
                            ? `${changedCount} unsaved`
                            : "Up to date"}
                        </span>
                      }
                    />
                  </div>

                  <Can
                    permissions="staff.permissions.manage"
                    fallback={
                      <div className="flex items-center gap-2 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
                        <Lock className="size-3.5" />
                        You have view-only access.
                      </div>
                    }
                  >
                    <div className="space-y-2">
                      <Button
                        className="w-full"
                        onClick={handleSave}
                        disabled={isSaving || !isDirty}
                      >
                        {isSaving ? (
                          <Loader2 className="animate-spin" />
                        ) : (
                          <Save />
                        )}
                        {isSaving ? "Saving..." : "Save changes"}
                      </Button>

                      {isDirty && (
                        <Button
                          variant="ghost"
                          className="w-full"
                          onClick={resetChanges}
                          disabled={isSaving}
                        >
                          <RotateCcw />
                          Discard changes
                        </Button>
                      )}
                    </div>
                  </Can>
                </div>
              </Panel>
            </div>
          }
          main={
            <>
              {/* Sticky search + filters: stay reachable while scrolling */}
              <div className="sticky top-0 z-20 -mx-4 space-y-2 border-b bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:px-3">
                <SearchField
                  value={query}
                  onChange={setQuery}
                  placeholder="Search permissions..."
                  ariaLabel="Search permissions"
                />

                <div className="flex items-center gap-2">
                  <div
                    role="radiogroup"
                    aria-label="Filter permissions"
                    className="flex flex-1 gap-1 rounded-full bg-muted p-1"
                  >
                    {FILTERS.map((f) => (
                      <button
                        key={f.value}
                        type="button"
                        role="radio"
                        aria-checked={filter === f.value}
                        onClick={() => setFilter(f.value)}
                        className={cn(
                          "h-9 flex-1 rounded-full text-sm font-medium transition-colors",
                          filter === f.value
                            ? "bg-background shadow-sm"
                            : "text-muted-foreground",
                        )}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={toggleAllSections}
                    className="h-10 shrink-0 rounded-full px-3 text-sm font-medium text-primary active:bg-muted"
                  >
                    {allCollapsed ? "Expand all" : "Collapse all"}
                  </button>
                </div>
              </div>

              {categories.length === 0 ? (
                <Panel>
                  <EmptyState
                    icon={ShieldCheck}
                    title={
                      isFiltering
                        ? "No matching permissions"
                        : "No permissions available"
                    }
                    description={
                      isFiltering
                        ? "Try another search or filter."
                        : "No active permissions are currently available."
                    }
                  />
                </Panel>
              ) : (
                categories.map(([category, permissions]) => {
                  const keys = permissions.map((p) => p.permission_key);
                  const count = keys.filter((k) => selectedSet.has(k)).length;
                  const all = count === keys.length;
                  const isOpen = !collapsed.has(category) || isFiltering;

                  return (
                    <section
                      key={category}
                      className="overflow-hidden rounded-2xl border bg-card"
                    >
                      {/* Header: two separate controls, so a tap never hits the wrong one */}
                      <div className="flex items-stretch">
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => toggleCollapsed(category)}
                          className="flex min-h-16 min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left transition-colors active:bg-muted/60 sm:px-5"
                        >
                          <ChevronDown
                            className={cn(
                              "size-5 shrink-0 text-muted-foreground transition-transform",
                              !isOpen && "-rotate-90",
                            )}
                          />
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate text-sm font-semibold">
                              {formatCategory(category)}
                            </h3>
                            <div className="mt-1.5 flex items-center gap-2.5">
                              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted sm:w-32">
                                <div
                                  className="h-full rounded-full bg-primary transition-all"
                                  style={{
                                    width: `${(count / keys.length) * 100}%`,
                                  }}
                                />
                              </div>
                              <span className="text-xs tabular-nums text-muted-foreground">
                                {count}/{keys.length}
                              </span>
                            </div>
                          </div>
                        </button>

                        <Can
                          permissions="staff.permissions.manage"
                          mode="disable"
                        >
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => toggleCategory(keys)}
                            aria-label={`${all ? "Clear" : "Select all"} ${formatCategory(category)} permissions`}
                            className="flex min-w-20 shrink-0 items-center justify-center border-l px-3 text-sm font-medium text-primary transition-colors active:bg-muted/60 disabled:pointer-events-none disabled:opacity-50"
                          >
                            {all ? "Clear" : "Select all"}
                          </button>
                        </Can>
                      </div>

                      {isOpen && (
                        <ul className="divide-y border-t">
                          {permissions.map((permission) => {
                            const checked = selectedSet.has(
                              permission.permission_key,
                            );

                            return (
                              <li key={permission.permission_key}>
                                <Can
                                  permissions="staff.permissions.manage"
                                  mode="disable"
                                >
                                  {/* The whole row is the switch: big, easy tap target */}
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={checked}
                                    disabled={isSaving}
                                    onClick={() =>
                                      togglePermission(
                                        permission.permission_key,
                                      )
                                    }
                                    className={cn(
                                      "flex min-h-16 w-full items-center gap-4 px-4 py-3.5 text-left transition-colors active:bg-muted/60 disabled:cursor-not-allowed disabled:opacity-60 sm:px-5",
                                      checked && "bg-primary/[0.04]",
                                    )}
                                  >
                                    <span className="min-w-0 flex-1">
                                      <span className="block text-sm font-medium">
                                        {permission.name}
                                      </span>

                                      {permission.description && (
                                        <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                                          {permission.description}
                                        </span>
                                      )}

                                      <code className="mt-1.5 hidden max-w-full break-all rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground sm:inline-block">
                                        {permission.permission_key}
                                      </code>
                                    </span>

                                    <SwitchVisual checked={checked} />
                                  </button>
                                </Can>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </section>
                  );
                })
              )}
            </>
          }
        />
      </div>

      {/* Sticky save bar: phones/tablets only, appears when something changed */}
      {isDirty && (
        <Can permissions={HELAPOZ_PERMISSIONS.STAFF_PERMISSIONS_MANAGE}>
          <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-4 pt-3 backdrop-blur pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden">
            <div className="mx-auto flex max-w-xl items-center gap-2">
              <Button
                variant="outline"
                className="h-12"
                onClick={resetChanges}
                disabled={isSaving}
              >
                <RotateCcw />
                Discard
              </Button>
              <Button
                className="h-12 flex-1"
                onClick={handleSave}
                disabled={isSaving}
              >
                {isSaving ? <Loader2 className="animate-spin" /> : <Save />}
                {isSaving ? "Saving..." : `Save ${changedCount} changes`}
              </Button>
            </div>
          </div>
        </Can>
      )}

      {/* View-only notice on small screens */}
      <Can
        permissions="staff.permissions.manage"
        fallback={
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-muted p-3 text-xs text-muted-foreground lg:hidden">
            <Lock className="size-3.5" />
            You have view-only access.
          </div>
        }
      >
        {null}
      </Can>
    </PageContainer>
  );
}