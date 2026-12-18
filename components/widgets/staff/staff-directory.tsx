"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Armchair,
  ChevronRight,
  LayoutGrid,
  List,
  Mail,
  Phone,
  Plus,
  UserRound,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DataState,
  ListItemLink,
  PageContainer,
  PageHeader,
  Pagination,
  Panel,
  RefreshButton,
  SearchField,
  StatCard,
  StatusBadge,
} from "@/components/widgets/layouts/page-kit";
import { Can } from "../auth/access-control";
import { useShopUsers } from "@/hooks/useShopUsers";
import { formatDate } from "@/lib/utils/helper-functions";
import { cn } from "@/lib/utils";
import { ViewMode } from "@/lib/types/helper.type";
import { Avatar, LegendDot } from "@/components/ui/icons";
import { BASICSYSTEMDATA, HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import { useStaffForm } from "@/hooks/useStaffForm";
import StaffFormModal from "@/components/models/staff-form-modal";
import { Badge } from "@/components/ui/badge";

export default function StaffDirectory() {
  const router = useRouter();

  const {
    users,
    total,
    page,
    totalPages,
    isLoading,
    setPage,
    refresh,
    seatSummary,
    createStaff,
    isCreating,
  } = useShopUsers();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [view, setView] = useState<ViewMode>("grid");
  const query = search.trim().toLowerCase();

  // Filters the currently loaded page only.
  const searchedUsers = useMemo(() => {
    if (!query) return users;

    return users.filter(
      (user) =>
        user.displayName.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        (user.phone ?? "").toLowerCase().includes(query),
    );
  }, [users, query]);

  const statusCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const user of searchedUsers) {
      const key = String(user.status);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [searchedUsers]);

  const filteredUsers = useMemo(
    () =>
      statusFilter === "all"
        ? searchedUsers
        : searchedUsers.filter((user) => String(user.status) === statusFilter),
    [searchedUsers, statusFilter],
  );

  // Seat maths
  const totalSeats = seatSummary?.totalPurchasedSeats ?? 0;
  const assignedSeats = seatSummary?.assignedSeats ?? 0;
  const revokedSeats = seatSummary?.revokedSeats ?? 0;
  const availableSeats = seatSummary?.availableSeats ?? 0;
  const pct = (n: number) =>
    totalSeats > 0 ? Math.min(100, (n / totalSeats) * 100) : 0;

  const staffForm = useStaffForm({
    createStaff,
  });

  // SHOP_ADMIN passes automatically; other roles need the "staff.create" key.
  const addButton =
    availableSeats > 0 ? (
      <Can permissions={HELAPOZ_PERMISSIONS.STAFF_CREATE}>
        <Button
          onClick={staffForm.openCreate}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700"
        >
          <Plus />
          Add Staff
        </Button>
      </Can>
    ) : undefined;

  return (
    <PageContainer>
      <PageHeader
        icon={Users}
        title="Staff Management"
        description="Manage your shop staff and their accounts."
        actions={addButton}
      />

      {!isLoading && availableSeats === 0 && (
        <div>
          <p className="text-sm text-red-700 dark:text-red-400">
            You can&apos;t add more staff members, because you&apos;ve reached your limit.
            To add more, please contact {BASICSYSTEMDATA.appNameCapitalize}
          </p>
        </div>
      )}

      {/* Bento: seats + totals */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/10 via-card to-card p-5 lg:col-span-2">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 text-primary/20 [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:16px_16px] [mask-image:linear-gradient(to_bottom_left,black,transparent_60%)]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-primary/15 blur-3xl"
          />

          <div className="relative space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/30 ring-4 ring-primary/15">
                  <Armchair className="size-5" />
                </span>
                <div className="leading-tight">
                  <h2 className="text-base font-semibold">
                    Additional user seats
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Purchased seats and how they&apos;re allocated.
                  </p>
                </div>
              </div>

              <div className="text-right leading-none">
                {isLoading ? (
                  <span className="block h-8 w-16 animate-pulse rounded bg-muted" />
                ) : (
                  <p className="text-3xl font-semibold tabular-nums tracking-tight">
                    {assignedSeats}
                    <span className="text-lg font-normal text-muted-foreground">
                      {" "}
                      / {totalSeats}
                    </span>
                  </p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">in use</p>
              </div>
            </div>

            {/* Segmented usage bar */}
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={totalSeats}
              aria-valuenow={assignedSeats}
              aria-label="Seat usage"
              className="flex h-3 w-full overflow-hidden rounded-full bg-muted"
            >
              {isLoading ? (
                <div className="h-full w-1/3 animate-pulse bg-muted-foreground/20" />
              ) : (
                <>
                  <div
                    className="h-full bg-gradient-to-r from-primary to-primary/70 transition-all duration-500"
                    style={{ width: `${pct(assignedSeats)}%` }}
                  />
                  <div
                    className="h-full bg-muted-foreground/40 transition-all duration-500"
                    style={{ width: `${pct(revokedSeats)}%` }}
                  />
                </>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <LegendDot
                className="bg-primary"
                label="Assigned"
                value={assignedSeats}
                loading={isLoading}
              />
              <LegendDot
                className="bg-emerald-500"
                label="Available"
                value={availableSeats}
                loading={isLoading}
              />
              <LegendDot
                className="bg-muted-foreground/40"
                label="Revoked"
                value={revokedSeats}
                loading={isLoading}
              />
              <LegendDot
                className="border border-foreground/30 bg-background"
                label="Total purchased"
                value={totalSeats}
                loading={isLoading}
              />
            </div>

            {!isLoading && availableSeats <= 0 && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-sm text-amber-700 dark:text-amber-400">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <p>
                  You have no available additional seats. Purchase more seats to
                  create additional Shop Users.
                </p>
              </div>
            )}
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <StatCard
            label="Total Shop Users"
            value={total}
            icon={Users}
            loading={isLoading}
          />
          <StatCard
            label="Displaying"
            value={filteredUsers.length}
            icon={UserRound}
            loading={isLoading}
            tone="muted"
          />
        </div>
      </div>

      {/* Directory */}
      <Panel
        title="Shop Users"
        description="View and manage staff accounts."
        toolbar={
          <>
            <SearchField
              value={search}
              onChange={setSearch}
              placeholder="Search this page..."
              ariaLabel="Search current staff page"
            />

            {/* View toggle */}
            <div
              role="group"
              aria-label="View mode"
              className="flex items-center rounded-lg border bg-muted/40 p-0.5"
            >
              {(
                [
                  { mode: "grid", icon: LayoutGrid, label: "Grid view" },
                  { mode: "list", icon: List, label: "List view" },
                ] as const
              ).map(({ mode, icon: Icon, label }) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setView(mode)}
                  aria-label={label}
                  aria-pressed={view === mode}
                  className={cn(
                    "flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    view === mode
                      ? "bg-background text-foreground shadow-sm"
                      : "hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" />
                </button>
              ))}
            </div>

            <RefreshButton
              onClick={refresh}
              loading={isLoading}
              label="Refresh staff list"
            />
          </>
        }
        footer={
          !isLoading && total > 0 ? (
            <Pagination
              page={page}
              totalPages={totalPages}
              total={total}
              itemLabel="staff members"
              loading={isLoading}
              onPrev={() => setPage((current) => current - 1)}
              onNext={() => setPage((current) => current + 1)}
            />
          ) : undefined
        }
      >
        {/* Status filter chips */}
        {!isLoading && statusCounts.size > 1 && (
          <div className="flex flex-wrap gap-1.5 px-4 pb-3 pt-1">
            {[
              ["all", searchedUsers.length] as const,
              ...Array.from(statusCounts.entries()),
            ].map(([key, count]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                aria-pressed={statusFilter === key}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  statusFilter === key
                    ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                    : "bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                {key === "all" ? "All" : key.toLowerCase()}
                <span
                  className={cn(
                    "rounded-full px-1.5 text-[10px] tabular-nums",
                    statusFilter === key
                      ? "bg-primary-foreground/20"
                      : "bg-muted",
                  )}
                >
                  {count}
                </span>
              </button>
            ))}
          </div>
        )}

        <DataState
          isLoading={isLoading}
          isEmpty={filteredUsers.length === 0}
          onRetry={refresh}
          loadingLabel="Loading staff members..."
          empty={{
            icon: Users,
            title:
              query || statusFilter !== "all"
                ? "No matching staff members"
                : "No Shop Users yet",
            description:
              query || statusFilter !== "all"
                ? "Try another search term or filter."
                : "Create your first Shop User to get started.",
            action:
              !query && statusFilter === "all" ? (
                <Can permissions={HELAPOZ_PERMISSIONS.STAFF_CREATE}>
                  <Button
                    size="sm"
                    onClick={() => router.push("/manage-staff/new")}
                  >
                    <Plus />
                    Add Staff
                  </Button>
                </Can>
              ) : undefined,
          }}
        >
          {view === "grid" ? (
            <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredUsers.map((user) => (
                <Link
                  key={user.membershipId}
                  href={`/manage-staff/${user.membershipId}`}
                  className="group relative flex flex-col gap-4 overflow-hidden rounded-xl border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-0.5 scale-x-0 bg-gradient-to-r from-primary to-primary/0 transition-transform duration-300 group-hover:scale-x-100"
                  />

                  <div className="flex items-start justify-between gap-3">
                    <Avatar name={user.displayName} />
                    <StatusBadge status={user.status} />
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <p className="truncate font-semibold leading-tight">
                      {user.displayName}
                    </p>
                    <p className="flex items-center gap-1.5 truncate text-sm text-muted-foreground">
                      <Mail className="size-3.5 shrink-0" />
                      <span className="truncate">{user.email}</span>
                    </p>
                    {user.phone && (
                      <p className="flex items-center gap-1.5 truncate text-sm text-muted-foreground">
                        <Phone className="size-3.5 shrink-0" />
                        <span className="truncate">{user.phone}</span>
                      </p>
                    )}
                  </div>
                  <Badge
                    variant={user.isPaidUser ? "default" : "outline"}
                    className={
                      user.isPaidUser
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
                        : "border-blue-500/30 bg-blue-500/10 text-blue-600"
                    }
                  >
                    {user.isPaidUser ? "Paid Seat" : "Unpaid Seat"}
                  </Badge>
                  <div className="mt-auto flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                    <span>Joined {formatDate(user.createdAt)}</span>
                    <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="divide-y">
              {filteredUsers.map((user) => (
                <ListItemLink
                  key={user.membershipId}
                  href={`/manage-staff/${user.membershipId}`}
                  icon={UserRound}
                  title={user.displayName}
                  subtitle={user.email}
                  caption={user.phone ?? undefined}
                  badge={<StatusBadge status={user.status} />}
                  meta={`Joined ${formatDate(user.createdAt)}`}
                />
              ))}
            </div>
          )}
        </DataState>
      </Panel>

      <StaffFormModal
        open={staffForm.isOpen}
        form={staffForm.form}
        errors={staffForm.errors}
        isSubmitting={staffForm.isSubmitting || isCreating}
        onOpenChange={staffForm.onOpenChange}
        onFieldChange={staffForm.setField}
        onSubmit={staffForm.submit}
        canAddPermission="staff.create"
      />
    </PageContainer>
  );
}
