"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Store,
  Menu,
  X,
  LogOut,
  Loader2,
  Plus,
  ChevronDown,
  ArrowRight,
  ScanBarcode,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { useShopLogout } from "@/hooks/useShopLogout";
import { useCurrentUser } from "@/hooks/use-current-user";

import {
  BASICSYSTEMDATA,
  navigationGroups,
} from "@/lib/constants/helper-constants";

const NEW_SALE_HREF = "/pos";

// Map navigation routes to their database permission keys.
const navigationPermissions: Record<string, string> = {
  "/dashboard": "dashboard.view",
  "/manage-staff": "staff.view",

  "/catalogue/manage-products": "products.view",
  "/catalogue/manage-categories": "products.categories.view",
  "/catalogue/manage-brands": "products.brands.view",

  "/manage-inventory/locations": "inventory.locations.manage",
  "/manage-inventory/opening-stock": "inventory.opening.manage",
  "/manage-inventory/receipts": "inventory.receive",
  "/manage-inventory/issues": "inventory.issues.manage",
  "/manage-inventory/adjustments": "inventory.adjustments.view",
  "/manage-inventory/transfers": "inventory.view",
  "/manage-inventory/reports": "inventory.reports.view",

  "/sales": "sales.view",
  "/invoices": "invoices.view",
};

export default function PosSidebar() {
  const pathname = usePathname();
  const user = useCurrentUser();

  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {
      products: true,
      inventory: false,
      sales: true,
    },
  );

  const { logout, isPending } = useShopLogout();

  // Shop Admin has full access.
  // Shop Users need an active permission grant.
  function hasPermission(permissionKey: string) {
    if (user.isShopAdmin) return true;

    return user.permissions.includes(permissionKey);
  }

  // Filter navigation items based on user permissions.
  const visibleNavigationGroups = navigationGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        const requiredPermission = navigationPermissions[item.href];

        // Unknown routes must not automatically become accessible.
        if (!requiredPermission) return false;

        return hasPermission(requiredPermission);
      }),
    }))
    .filter((group) => group.items.length > 0);

  // New Sale requires sales.create.
  const canCreateSale = hasPermission("sales.create");

  // Find the first available destination.
  const homeHref =
    visibleNavigationGroups[0]?.items[0]?.href ??
    (canCreateSale ? NEW_SALE_HREF : null);

  function isActive(href: string) {
    if (href === "/dashboard") return pathname === href;

    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function toggleGroup(key: string) {
    setExpandedGroups((current) => ({
      ...current,
      [key]: !current[key],
    }));
  }

  // Automatically expand the group containing the current page.
  useEffect(() => {
    const activeGroup = navigationGroups.find((group) =>
      group.items.some((item) => isActive(item.href)),
    );

    if (activeGroup?.collapsible) {
      setExpandedGroups((current) => ({
        ...current,
        [activeGroup.key]: true,
      }));
    }
  }, [pathname]);

  // Escape closes the mobile drawer, and the page behind it stays put.
  useEffect(() => {
    if (!isMobileOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMobileOpen(false);
    };
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isMobileOpen]);

  async function handleLogout() {
    setLogoutError(null);

    try {
      await logout();
    } catch {
      setLogoutError("Unable to log out. Please try again.");
    }
  }

  function closeMobileSidebar() {
    setIsMobileOpen(false);
  }

  const brandContent = (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-lg shadow-indigo-600/30">
        <Store className="size-5" />
      </span>

      <span className="min-w-0 leading-tight">
        <span className="block truncate text-sm font-bold tracking-widest text-slate-900">
          {BASICSYSTEMDATA.appName}
        </span>
        <span className="block text-[11px] text-slate-500">Point of Sale</span>
      </span>
    </>
  );

  const brand = homeHref ? (
    <Link
      href={homeHref}
      onClick={closeMobileSidebar}
      className="flex min-w-0 items-center gap-3"
    >
      {brandContent}
    </Link>
  ) : (
    <div className="flex min-w-0 items-center gap-3">{brandContent}</div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden">
        {brand}

        <div className="flex shrink-0 items-center gap-2">
          {canCreateSale && (
            <Link
              href={NEW_SALE_HREF}
              className="flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/25 active:scale-95"
            >
              <Plus className="size-4" />
              Sale
            </Link>
          )}

          <button
            type="button"
            onClick={() => setIsMobileOpen((current) => !current)}
            aria-label={isMobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMobileOpen}
            className="flex size-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50"
          >
            <Menu className="size-5" />
          </button>
        </div>
      </header>

      {/* Mobile backdrop */}
      {isMobileOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={closeMobileSidebar}
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white text-slate-600 transition-[transform,visibility] duration-200 lg:translate-x-0 ${
          isMobileOpen
            ? "translate-x-0 shadow-2xl lg:shadow-none"
            : "-translate-x-full max-lg:invisible"
        }`}
      >
        {/* Register header: brand, terminal status, primary action */}
        <div className="space-y-3 border-b border-slate-200 bg-gradient-to-b from-indigo-50/80 to-white p-3">
          <div className="flex items-center justify-between gap-2">
            {brand}

            <button
              type="button"
              onClick={closeMobileSidebar}
              aria-label="Close sidebar"
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
        <div className="space-y-3 bg-gradient-to-b from-indigo-50/80 to-white p-4">
          {canCreateSale && (
            <Link
              href={NEW_SALE_HREF}
              onClick={closeMobileSidebar}
              className="group flex items-center gap-3 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-700 p-2.5 text-white shadow-lg shadow-indigo-600/30 transition hover:from-indigo-500 hover:to-indigo-600 active:scale-[0.98]"
            >
              <span className="flex size-9 items-center justify-center rounded-lg bg-white/15">
                <ScanBarcode className="size-5" />
              </span>

              <span className="flex-1 leading-tight">
                <span className="block text-sm font-semibold">New sale</span>
                <span className="block text-[11px] text-indigo-200">
                  Open checkout
                </span>
              </span>

              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          )}
        </div>

        {/* Grouped navigation */}
        <nav
          aria-label="Main"
          className="flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 py-3"
        >
          {visibleNavigationGroups.length > 0 ? (
            visibleNavigationGroups.map((group) => {
              // Always-open groups: a section label with tile-style links.
              if (!group.collapsible) {
                return (
                  <div key={group.key} className="space-y-1 pb-2">
                    <p className="px-2 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                      {group.title}
                    </p>

                    {group.items.map((item) => {
                      const active = isActive(item.href);
                      const Icon = item.icon;

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={closeMobileSidebar}
                          aria-current={active ? "page" : undefined}
                          className={`group flex items-center gap-3 rounded-xl p-1.5 text-sm font-medium transition-colors ${
                            active
                              ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/25"
                              : "text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span
                            className={`flex size-8 items-center justify-center rounded-lg transition-colors ${
                              active
                                ? "bg-white/15"
                                : "bg-slate-100 text-slate-500 group-hover:bg-indigo-100 group-hover:text-indigo-600"
                            }`}
                          >
                            <Icon className="size-4" />
                          </span>
                          {item.title}
                        </Link>
                      );
                    })}
                  </div>
                );
              }

              // Collapsible groups: a module row with a tree of pages.
              const GroupIcon = group.icon;
              const groupActive = group.items.some((item) =>
                isActive(item.href),
              );
              const isExpanded = Boolean(expandedGroups[group.key]);
              const panelId = `nav-group-${group.key}`;

              return (
                <div
                  key={group.key}
                  className={`rounded-xl border transition-colors ${
                    isExpanded
                      ? "border-slate-200 bg-slate-50/60"
                      : "border-transparent"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.key)}
                    aria-expanded={isExpanded}
                    aria-controls={panelId}
                    className="flex w-full items-center gap-2 rounded-xl p-1.5 text-left text-[13px] font-semibold text-slate-800 transition-colors hover:bg-slate-100/70"
                  >
                    <span
                      className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
                        groupActive
                          ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {GroupIcon && <GroupIcon className="size-4" />}
                    </span>

                    <span className="min-w-0 flex-1">{group.title}</span>

                    <ChevronDown
                      className={`size-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                        isExpanded ? "" : "-rotate-90"
                      }`}
                    />
                  </button>

                  <div
                    id={panelId}
                    className={`grid transition-all duration-200 ${
                      isExpanded
                        ? "visible grid-rows-[1fr]"
                        : "invisible grid-rows-[0fr]"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <ul className="mb-2 ml-[1.4rem] mr-1.5 mt-1 space-y-0.5 border-l border-slate-200 pl-3">
                        {group.items.map((item) => {
                          const active = isActive(item.href);
                          const Icon = item.icon;

                          return (
                            <li key={item.href} className="relative">
                              {active && (
                                <span className="absolute -left-[13.5px] top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-indigo-600" />
                              )}

                              <Link
                                href={item.href}
                                onClick={closeMobileSidebar}
                                aria-current={active ? "page" : undefined}
                                className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
                                  active
                                    ? "bg-white text-indigo-700 shadow-sm ring-1 ring-indigo-100"
                                    : "text-slate-600 hover:bg-white hover:text-slate-900"
                                }`}
                              >
                                <Icon
                                  className={`size-4 shrink-0 ${
                                    active
                                      ? "text-indigo-600"
                                      : "text-slate-400"
                                  }`}
                                />
                                <span className="truncate">{item.title}</span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 px-3 py-6 text-center">
              <p className="text-sm font-medium text-slate-600">
                No available modules
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-400">
                Contact your Shop Admin to request access.
              </p>
            </div>
          )}
        </nav>

        {/* Session footer */}
        <div className="border-t border-slate-200 bg-slate-50 p-3">
          {logoutError && (
            <p role="alert" className="mb-2 text-xs text-red-600">
              {logoutError}
            </p>
          )}

          {/* <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              {user.isShopAdmin ? (
                <ShieldCheck className="size-[18px]" />
              ) : (
                <UserRound className="size-[18px]" />
              )}
            </span>

            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-semibold text-slate-900">
                {user.isShopAdmin ? "Shop Admin" : "Shop User"}
              </p>
              <p className="text-[11px] text-slate-500">Signed in</p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={isPending}
              aria-label={isPending ? "Logging out" : "Logout"}
              title="Logout"
              className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
            >
              {isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <LogOut className="size-4" />
              )}
            </button>
          </div> */}
        </div>
      </aside>
    </>
  );
}
