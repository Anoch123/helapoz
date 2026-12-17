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
  Receipt,
  Store,
  Timer,
  Users,
  WifiOff,
  type LucideIcon,
} from "lucide-react";

import { useShopLogout } from "@/hooks/useShopLogout";
import { useCurrentUser } from "@/hooks/use-current-user";
import {
  accountActions,
  menuItemCls,
  navigationGroups,
  navigationItems,
  notifications,
  panelCls,
  sectionLabelCls,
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

// Page titles come from the sidebar groups, so both always show the same name.
// navigationItems covers routes that are not in the sidebar.
const pageTitles = [
  ...navigationGroups.flatMap((group) => group.items),
  ...navigationItems,
].sort((a, b) => b.href.length - a.href.length);

const toolBtn =
  "relative flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500";

const divider = <span className="h-6 w-px shrink-0 bg-slate-200" aria-hidden />;

/* ------------------------------------------------------------------ */
/* Hooks                                                               */
/* ------------------------------------------------------------------ */

/** Ticks every second. Returns null until mounted to avoid hydration mismatch. */
function useClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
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

export default function PosTopbar() {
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

  // Longest matching route wins, so nested routes resolve to their section.
  const current = pageTitles.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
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
        <Icon className="size-4 text-slate-400" />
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
      className="sticky top-0 z-30 hidden h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 lg:flex"
    >
      {/* Left: page title and shop, then stock location */}
      <div className="flex min-w-0 items-center gap-4">
        <div className="min-w-0 leading-tight">
          <h1 className="truncate text-base font-semibold text-slate-900">
            {current?.title ?? "Dashboard"}
          </h1>
          <p className="truncate text-xs text-slate-500">
            {user.shop?.name}
            {user.shop?.businessType && (
              <span className="capitalize">
                {" · "}
                {replaceUnderscoresWithSpaces(user.shop.businessType)}
              </span>
            )}
          </p>
        </div>

        {divider}
        <InventoryLocationSelector />
      </div>

      {/* Right: clock, status, actions */}
      <div className="flex shrink-0 items-center gap-1.5">
        {/* Clock */}
        <p
          className="mr-2 hidden whitespace-nowrap text-sm tabular-nums text-slate-500 xl:block"
          aria-live="off"
        >
          {now
            ? now.toLocaleDateString([], {
                weekday: "short",
                day: "numeric",
                month: "short",
              })
            : " "}
          <span className="ml-2 font-semibold text-slate-900">
            {now
              ? now.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "--:--"}
          </span>
        </p>

        {/* Connection: quiet when online, loud when offline */}
        <div
          role="status"
          className={`mr-1 flex h-9 items-center gap-2 rounded-lg px-2.5 text-xs font-medium ${
            online ? "text-slate-500" : "bg-red-600 text-white"
          }`}
        >
          {online ? (
            <span className="size-2 rounded-full bg-emerald-500" />
          ) : (
            <WifiOff className="size-4" />
          )}
          <span className={online ? "sr-only xl:not-sr-only" : ""}>
            {online ? "Online" : "Offline"}
          </span>
        </div>

        {/* Subscription: coloured only when it needs attention */}
        <div className="relative">
          <button
            type="button"
            aria-label={`Subscription: ${plan?.name ?? "No plan"}, ${sub.label}`}
            aria-expanded={panel === "subscription"}
            aria-haspopup="dialog"
            onClick={() => togglePanel("subscription")}
            className={`flex h-9 items-center gap-2 whitespace-nowrap rounded-lg border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              needsAttention
                ? subStyle.chip
                : "border-slate-200 text-slate-700 hover:bg-slate-100"
            }`}
          >
            <CreditCard className="size-4" />
            <span className="max-w-[110px] truncate">
              {plan?.name ?? "No plan"}
            </span>
            {needsAttention && <span>· {sub.label}</span>}
          </button>

          {panel === "subscription" && (
            <div
              role="dialog"
              aria-label="Subscription"
              className={`${panelCls} w-[22rem]`}
            >
              {/* Plan summary */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 p-4">
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-slate-900">
                    {plan?.name ?? "No active plan"}
                  </p>
                  {plan && (
                    <p className="text-sm text-slate-500">
                      {formatMoney(plan.monthlyPrice)} / month
                    </p>
                  )}
                </div>
                {subscription?.status && (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-slate-700">
                    {replaceUnderscoresWithSpaces(subscription.status)}
                  </span>
                )}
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
                      className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100"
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
                <dl className="border-t border-slate-200 p-2">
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

        {/* Fullscreen */}
        <button
          type="button"
          aria-label={fullscreen ? "Exit full screen" : "Enter full screen"}
          onClick={toggleFullscreen}
          className={toolBtn}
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
            className={`${toolBtn} ${panel === "notifications" ? "bg-slate-100 text-slate-900" : ""}`}
          >
            <Bell className="size-[18px]" />
            {unreadCount > 0 && (
              <span
                className={`absolute right-0.5 top-0.5 flex min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-4 text-white ring-2 ring-white ${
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
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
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
                <p className="px-4 py-8 text-center text-sm text-slate-500">
                  You&apos;re all caught up.
                </p>
              ) : (
                <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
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
                                : "font-medium text-slate-900"
                            }`}
                          >
                            {n.title}
                          </p>
                          <p className="text-xs text-slate-500">{n.meta}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        {divider}

        {/* Cashier menu */}
        <div className="relative">
          <button
            type="button"
            aria-label={`Account menu for ${user.displayName}`}
            aria-expanded={panel === "user"}
            aria-haspopup="menu"
            onClick={() => togglePanel("user")}
            className={`flex items-center gap-2.5 rounded-lg p-1 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              panel === "user" ? "bg-slate-100" : ""
            }`}
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
              {nameInitialLetters(user.displayName)}
            </span>
            <span className="hidden text-left leading-tight xl:block">
              <span className="block max-w-32 truncate text-sm font-semibold text-slate-900">
                {user.displayName}
              </span>
              <span className="block text-[11px] capitalize text-slate-500">
                {replaceUnderscoresWithSpaces(user.role)}
              </span>
            </span>
            <ChevronDown
              className={`size-4 text-slate-400 transition-transform ${
                panel === "user" ? "rotate-180" : ""
              }`}
            />
          </button>

          {panel === "user" && (
            <div role="menu" className={`${panelCls} w-72`}>
              {/* Identity */}
              <div className="p-4">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {user.displayName}
                </p>
                <p className="truncate text-xs text-slate-500">{user.email}</p>
                <p className="mt-1 text-xs capitalize text-slate-500">
                  {replaceUnderscoresWithSpaces(user.role)}
                  {" · "}
                  {replaceUnderscoresWithSpaces(user.membershipStatus)}
                </p>

                {/* Shop */}
                <div className="mt-3 space-y-1.5 rounded-lg bg-slate-50 p-2.5 text-xs">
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

              {/* Account */}
              <div className="border-t border-slate-200 p-2">
                <p className={sectionLabelCls}>Account</p>
                {accountActions.map(renderAction)}
              </div>

              {/* Logout */}
              <div className="border-t border-slate-200 p-2">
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
    <div className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm">
      <dt className="flex items-center gap-2.5 text-slate-500">
        <Icon className="size-4 text-slate-400" />
        {label}
      </dt>
      <dd className="font-medium capitalize text-slate-800">{value}</dd>
    </div>
  );
}