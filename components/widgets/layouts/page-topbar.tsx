"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  CalendarClock,
  Check,
  ChevronDown,
  CreditCard,
  Hash,
  Loader2,
  LogOut,
  Maximize2,
  Minimize2,
  Power,
  Receipt,
  Store,
  Timer,
  Users,
  Wifi,
  WifiOff,
  type LucideIcon,
} from "lucide-react";

import { useShopLogout } from "@/hooks/useShopLogout";
import { useCurrentUser } from "@/hooks/use-current-user";
import {
  accountActions,
  iconBtn,
  navigationItems,
  notifications,
  shiftActions,
  subStyles,
} from "@/lib/constants/helper-constants";
import { MenuAction, Panel } from "@/lib/types/helper.type";
import {
  formatDate,
  formatMoney,
  getSubscriptionState,
  nameInitialLetters,
  replaceUnderscoresWithSpaces,
} from "@/lib/utils/helper-functions";
import InventoryLocationSelector from "@/components/widgets/layouts/inventory-location-selector";

/* ------------------------------------------------------------------ */
/* Hooks                                                               */
/* ------------------------------------------------------------------ */

/** Ticks every second. Returns null until mounted to avoid hydration mismatch. */
function useClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}

function useFullscreen() {
  const [fullscreen, setFullscreen] = useState(false);
  useEffect(() => {
    const sync = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  function toggle() {
    const action = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
    // Browsers can refuse (e.g. iframe, permissions); the UI simply stays as is.
    action.catch(() => {});
  }

  return { fullscreen, toggle };
}

/* ------------------------------------------------------------------ */
/* Shared styles                                                       */
/* ------------------------------------------------------------------ */

const panelCls =
  "absolute right-0 top-full z-40 mt-2 overflow-hidden rounded-xl border bg-white shadow-lg shadow-slate-900/10";

const menuItemCls =
  "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500";

const sectionLabelCls = "px-3 pb-1 pt-2 text-xs font-medium text-slate-400";

/* ------------------------------------------------------------------ */
/* Topbar                                                              */
/* ------------------------------------------------------------------ */

type PosTopbarProps = {
  /** Called when the cashier chooses "Close register". */
  onCloseRegister?: () => void;
};

export default function PosTopbar({ onCloseRegister }: PosTopbarProps) {
  const pathname = usePathname();
  const { logout, isPending } = useShopLogout();
  const user = useCurrentUser();
  const now = useClock();
  const online = useOnline();
  const { fullscreen, toggle: toggleFullscreen } = useFullscreen();

  const [panel, setPanel] = useState<Panel>(null);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());

  const rootRef = useRef<HTMLDivElement>(null);

  const subscription = user.subscription;
  const plan = subscription?.plan;
  const sub = getSubscriptionState(subscription, now);
  const subStyle = subStyles[sub.tone];
  const SubIcon = subStyle.icon;
  const needsAttention = sub.tone === "warn" || sub.tone === "danger";

  // Longest matching nav item wins, so nested routes resolve to their section.
  const current = useMemo(
    () =>
      [...navigationItems]
        .sort((a, b) => b.href.length - a.href.length)
        .find(
          (item) =>
            pathname === item.href || pathname.startsWith(`${item.href}/`),
        ),
    [pathname],
  );

  // Close panels on outside click / Escape
  useEffect(() => {
    function onPointer(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setPanel(null);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setPanel(null);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  // Close any open panel when the route changes
  useEffect(() => {
    setPanel(null);
  }, [pathname]);

  function togglePanel(next: Exclude<Panel, null>) {
    setPanel((p) => (p === next ? null : next));
  }

  async function handleLogout() {
    setLogoutError(null);
    try {
      await logout();
    } catch {
      setLogoutError("Couldn't log out. Check your connection and try again.");
    }
  }

  // Subscription problems appear in the notifications list too
  const allNotifications = useMemo(
    () =>
      needsAttention
        ? [
            {
              id: "subscription-alert",
              title:
                sub.tone === "danger"
                  ? "Subscription needs attention"
                  : "Subscription renews soon",
              meta: sub.message,
              tone: subStyle.dot,
            },
            ...notifications,
          ]
        : notifications,
    [needsAttention, sub.tone, sub.message, subStyle.dot],
  );

  const unreadCount = allNotifications.filter((n) => !readIds.has(n.id)).length;

  function markAllRead() {
    setReadIds(new Set(allNotifications.map((n) => n.id)));
  }

  function renderAction(a: MenuAction) {
    const Icon = a.icon;
    const body = (
      <>
        <Icon className="size-4 text-slate-500" />
        {a.label}
      </>
    );

    if (a.href) {
      return (
        <Link
          key={a.label}
          href={a.href}
          role="menuitem"
          onClick={() => setPanel(null)}
          className={menuItemCls}
        >
          {body}
        </Link>
      );
    }

    return (
      <button
        key={a.label}
        type="button"
        role="menuitem"
        className={menuItemCls}
        onClick={() => {
          a.onSelect?.();
          setPanel(null);
        }}
      >
        {body}
      </button>
    );
  }

  return (
    <header
      ref={rootRef}
      className="sticky top-0 z-30 hidden h-16 items-center justify-between gap-6 border-b bg-background/85 px-8 backdrop-blur lg:flex"
    >
      {/* Left: page title, shop, stock location */}
      <div className="flex min-w-0 items-center gap-5">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold leading-tight tracking-tight">
            {current?.title ?? "Dashboard"}
          </h1>
          <p className="flex items-center gap-2 truncate text-xs text-muted-foreground">
            {user.shop?.name && (
              <span className="truncate font-semibold text-foreground/80">
                {user.shop.name.toLocaleUpperCase()}
              </span>
            )}
            {user.shop?.businessType && (
              <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium capitalize text-emerald-700">
                {user.shop.businessType}
              </span>
            )}
          </p>
        </div>

        <span className="h-8 w-px bg-border" aria-hidden />
        <InventoryLocationSelector />
      </div>

      {/* Right: clock, status, actions */}
      <div className="flex items-center gap-2">
        {/* Clock */}
        <div
          className="mr-2 text-right leading-tight tabular-nums"
          aria-live="off"
        >
          <p className="text-sm font-semibold">
            {now
              ? now.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "--:--"}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {now
              ? now.toLocaleDateString([], {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                })
              : " "}
          </p>
        </div>

        {/* Connection */}
        <div
          role="status"
          className={`flex h-10 items-center gap-2 rounded-lg border px-3 text-xs font-semibold ${
            online
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {online ? (
            <Wifi className="size-4" />
          ) : (
            <WifiOff className="size-4" />
          )}
          {online ? "Online" : "Offline"}
        </div>

        {/* Subscription */}
        <div className="relative">
          <button
            type="button"
            aria-label="Subscription details"
            aria-expanded={panel === "subscription"}
            aria-haspopup="dialog"
            onClick={() => togglePanel("subscription")}
            className={`flex h-10 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${subStyle.chip}`}
          >
            <span className="relative flex size-2">
              {sub.tone === "danger" && (
                <span
                  className={`absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:animate-none ${subStyle.dot}`}
                />
              )}
              <span
                className={`relative inline-flex size-2 rounded-full ${subStyle.dot}`}
              />
            </span>
            <span className="max-w-[110px] truncate">
              {plan?.name ?? "No plan"}
            </span>
            <span className="h-3.5 w-px bg-current opacity-20" />
            <span>{sub.label}</span>
          </button>

          {panel === "subscription" && (
            <div
              role="dialog"
              aria-label="Subscription"
              className={`${panelCls} w-[22rem]`}
            >
              {/* Plan summary */}
              <div className="border-b bg-slate-50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500">
                      Current plan
                    </p>
                    <p className="truncate text-lg font-semibold tracking-tight text-slate-900">
                      {plan?.name ?? "No active plan"}
                    </p>
                    {plan && (
                      <p className="text-sm text-slate-600">
                        {formatMoney(plan.monthlyPrice)}
                        <span className="text-slate-400"> / month</span>
                      </p>
                    )}
                  </div>
                  {subscription?.status && (
                    <span className="shrink-0 rounded-md bg-white px-2 py-0.5 text-[11px] font-medium capitalize text-slate-700 ring-1 ring-slate-200">
                      {replaceUnderscoresWithSpaces(subscription.status)}
                    </span>
                  )}
                </div>
              </div>

              {/* Status + billing progress */}
              <div className="space-y-3 p-4">
                <div
                  className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs font-medium ${subStyle.banner}`}
                >
                  <SubIcon className="mt-0.5 size-4 shrink-0" />
                  <p>{sub.message}</p>
                </div>

                {subscription && sub.daysLeft !== null && (
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                      <span>Billing cycle</span>
                      <span>
                        {sub.daysLeft} {sub.daysLeft === 1 ? "day" : "days"}{" "}
                        left
                      </span>
                    </div>
                    <div
                      className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(sub.progress)}
                      aria-label="Billing cycle progress"
                    >
                      <div
                        className={`h-full rounded-full transition-all ${subStyle.bar}`}
                        style={{ width: `${sub.progress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Details */}
              {subscription && (
                <dl className="space-y-0.5 border-t p-2">
                  <SubRow
                    icon={CreditCard}
                    label="Access type"
                    value={replaceUnderscoresWithSpaces(
                      subscription.accessType ?? "—",
                    )}
                  />
                  <SubRow
                    icon={CalendarClock}
                    label="Period ends"
                    value={
                      subscription.currentPeriodEnd
                        ? formatDate(subscription.currentPeriodEnd)
                        : "—"
                    }
                  />
                  <SubRow
                    icon={Receipt}
                    label="Next billing"
                    value={
                      subscription.nextBillingDate
                        ? formatDate(subscription.nextBillingDate)
                        : "—"
                    }
                  />
                  <SubRow
                    icon={Users}
                    label="Included users"
                    value={
                      plan?.includedShopUsers != null
                        ? `${plan.includedShopUsers} users`
                        : "—"
                    }
                  />
                  <SubRow
                    icon={Users}
                    label="Extra user"
                    value={
                      plan?.additionalUserPrice != null
                        ? `${formatMoney(plan.additionalUserPrice)} one-time`
                        : "—"
                    }
                  />
                  <SubRow
                    icon={Timer}
                    label="Grace period"
                    value={`${subscription.gracePeriodDays ?? 0} days`}
                  />
                </dl>
              )}
            </div>
          )}
        </div>

        <span className="mx-1 h-8 w-px bg-border" aria-hidden />

        {/* Fullscreen */}
        <button
          type="button"
          aria-label={fullscreen ? "Exit full screen" : "Enter full screen"}
          onClick={toggleFullscreen}
          className={iconBtn}
        >
          {fullscreen ? (
            <Minimize2 className="size-[18px]" />
          ) : (
            <Maximize2 className="size-[18px]" />
          )}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            aria-label={
              unreadCount > 0
                ? `Notifications, ${unreadCount} unread`
                : "Notifications"
            }
            aria-expanded={panel === "notifications"}
            aria-haspopup="dialog"
            onClick={() => togglePanel("notifications")}
            className={`${iconBtn} ${panel === "notifications" ? "bg-muted text-foreground" : ""}`}
          >
            <Bell className="size-[18px]" />
            {unreadCount > 0 && (
              <span
                className={`absolute right-1.5 top-1.5 flex min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-4 text-white ring-2 ring-background ${
                  needsAttention ? subStyle.dot : "bg-indigo-600"
                }`}
              >
                {unreadCount}
              </span>
            )}
          </button>

          {panel === "notifications" && (
            <div
              role="dialog"
              aria-label="Notifications"
              className={`${panelCls} w-80`}
            >
              <div className="flex items-center justify-between border-b px-4 py-3">
                <p className="text-sm font-semibold">Notifications</p>
                <button
                  type="button"
                  onClick={markAllRead}
                  disabled={unreadCount === 0}
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-500 disabled:text-slate-400"
                >
                  <Check className="size-3.5" />
                  Mark all as read
                </button>
              </div>

              {allNotifications.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                  You&apos;re all caught up.
                </p>
              ) : (
                <ul className="max-h-96 divide-y overflow-y-auto">
                  {allNotifications.map((n) => {
                    const read = readIds.has(n.id);
                    return (
                      <li
                        key={n.id}
                        className="flex gap-3 px-4 py-3 transition hover:bg-slate-50"
                      >
                        <span
                          className={`mt-1.5 size-2 shrink-0 rounded-full ${
                            read ? "bg-slate-200" : n.tone
                          }`}
                        />
                        <div className="min-w-0">
                          <p
                            className={`text-sm ${
                              read
                                ? "font-normal text-slate-500"
                                : "font-medium"
                            }`}
                          >
                            {n.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {n.meta}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Cashier menu */}
        <div className="relative">
          <button
            type="button"
            aria-expanded={panel === "user"}
            aria-haspopup="menu"
            onClick={() => togglePanel("user")}
            className={`flex items-center gap-2.5 rounded-lg border bg-background py-1 pl-1 pr-2.5 transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              panel === "user" ? "bg-muted" : ""
            }`}
          >
            <span className="flex size-8 items-center justify-center rounded-md bg-indigo-600 text-xs font-semibold text-white">
              {nameInitialLetters(user.displayName)}
            </span>
            <span className="text-left leading-tight">
              <span className="block text-xs font-semibold">
                {user.displayName}
              </span>
              <span className="block text-[11px] capitalize text-muted-foreground">
                {replaceUnderscoresWithSpaces(user.role)}
              </span>
            </span>
            <ChevronDown
              className={`size-4 text-muted-foreground transition-transform ${
                panel === "user" ? "rotate-180" : ""
              }`}
            />
          </button>

          {panel === "user" && (
            <div role="menu" className={`${panelCls} w-72`}>
              {/* Identity */}
              <div className="border-b bg-slate-50 p-4">
                <div className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-lg bg-indigo-600 text-sm font-semibold text-white">
                    {nameInitialLetters(user.displayName)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {user.displayName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="rounded-md bg-indigo-600/10 px-2 py-0.5 text-[11px] font-medium capitalize text-indigo-700">
                    {replaceUnderscoresWithSpaces(user.role)}
                  </span>
                  <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium capitalize text-emerald-700">
                    {replaceUnderscoresWithSpaces(user.membershipStatus)}
                  </span>
                </div>

                {/* Shop */}
                <div className="mt-3 space-y-1.5 rounded-lg border bg-white p-2.5 text-xs">
                  <p className="flex items-center gap-2 font-medium text-slate-700">
                    <Store className="size-3.5 text-slate-400" />
                    <span className="truncate">
                      {user.shop?.name}
                      {user.shop?.city ? `, ${user.shop.city}` : ""}
                    </span>
                  </p>
                  {user.shop?.shopCode && (
                    <p className="flex items-center gap-2 text-slate-500">
                      <Hash className="size-3.5 text-slate-400" />
                      <span className="font-mono">{user.shop.shopCode}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Shift */}
              <div className="p-2">
                <p className={sectionLabelCls}>Shift</p>
                {shiftActions.map(renderAction)}
                <button
                  type="button"
                  role="menuitem"
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-amber-700 transition hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  onClick={() => {
                    onCloseRegister?.();
                    setPanel(null);
                  }}
                >
                  <Power className="size-4" />
                  Close register
                </button>
              </div>

              {/* Account */}
              <div className="border-t p-2">
                <p className={sectionLabelCls}>Account</p>
                {accountActions.map(renderAction)}
              </div>

              {/* Logout */}
              <div className="border-t p-2">
                {logoutError && (
                  <p role="alert" className="px-3 py-1 text-xs text-red-600">
                    {logoutError}
                  </p>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  disabled={isPending}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-60"
                >
                  {isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <LogOut className="size-4" />
                  )}
                  {isPending ? "Logging out…" : "Log out"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Small components                                                    */
/* ------------------------------------------------------------------ */

function SubRow({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm transition hover:bg-slate-50">
      <dt className="flex items-center gap-2.5 text-slate-500">
        <Icon className="size-4 text-slate-400" />
        {label}
      </dt>
      <dd className="font-medium capitalize text-slate-800">{value}</dd>
    </div>
  );
}