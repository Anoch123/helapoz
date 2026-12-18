"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Store, Menu, X, Plus, ScanBarcode } from "lucide-react";

import { useCurrentUser } from "@/hooks/use-current-user";

import {
  BASICSYSTEMDATA,
  HELAPOZ_PERMISSIONS,
  navigationGroups,
} from "@/lib/constants/helper-constants";

const NEW_SALE_HREF = "/pos";

// Map navigation routes to their database permission keys.
const navigationPermissions: Record<string, string> = {
  "/dashboard": HELAPOZ_PERMISSIONS.DASHBOARD_VIEW,
  "/manage-staff": HELAPOZ_PERMISSIONS.STAFF_VIEW,

  "/catalogue/manage-products": HELAPOZ_PERMISSIONS.PRODUCTS_VIEW,
  "/catalogue/manage-categories": HELAPOZ_PERMISSIONS.PRODUCTS_CATEGORIES_VIEW,
  "/catalogue/manage-brands": HELAPOZ_PERMISSIONS.PRODUCTS_BRANDS_VIEW,

  "/manage-inventory/inventory-locations": HELAPOZ_PERMISSIONS.INVENTORY_LOCATIONS_VIEW,
  "/manage-inventory/inventory-opening-stock": HELAPOZ_PERMISSIONS.INVENTORY_OPENING_VIEW,
  "/manage-inventory/inventory-receipts": HELAPOZ_PERMISSIONS.INVENTORY_RECEIPTS_VIEW,
  "/manage-inventory/inventory-issues": HELAPOZ_PERMISSIONS.INVENTORY_ISSUE_VIEW,
  "/manage-inventory/inventory-adjustments": HELAPOZ_PERMISSIONS.INVENTORY_ADJUSTMENTS_VIEW,
  "/manage-inventory/inventory-transfers": HELAPOZ_PERMISSIONS.INVENTORY_TRANSFERS_VIEW,
  "/manage-inventory/inventory-reports": HELAPOZ_PERMISSIONS.INVENTORY_REPORTS_VIEW,

  "/reports/system-invoices": HELAPOZ_PERMISSIONS.SYSTEM_INVOICES_VIEW,
};

export default function PosSidebar() {
  const pathname = usePathname();
  const user = useCurrentUser();

  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Shop Admin has full access.
  // Shop Users need an active permission grant.
  function hasPermission(permissionKey: string) {
    if (user.isShopAdmin) return true;

    return user.permissions.includes(permissionKey);
  }

  // Show only the pages this user may open.
  // Unknown routes must not automatically become accessible.
  const menu = navigationGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        const requiredPermission = navigationPermissions[item.href];

        return Boolean(requiredPermission) && hasPermission(requiredPermission);
      }),
    }))
    .filter((group) => group.items.length > 0);

  // New Sale requires sales.create.
  const canCreateSale = hasPermission("sales.create");

  // Find the first available destination.
  const homeHref =
    menu[0]?.items[0]?.href ?? (canCreateSale ? NEW_SALE_HREF : null);

  function isActive(href: string) {
    if (href === "/dashboard") return pathname === href;

    return pathname === href || pathname.startsWith(`${href}/`);
  }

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

  function closeMenu() {
    setIsMobileOpen(false);
  }

  const logo = (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
      <Store className="size-5" />
    </span>
  );

  const brandName = (
    <span className="min-w-0 leading-tight">
      <span className="block truncate text-sm font-bold tracking-widest text-slate-900">
        {BASICSYSTEMDATA.appName}
      </span>
      <span className="block text-[11px] text-slate-500">Point of Sale</span>
    </span>
  );

  return (
    <>
      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden">
        {homeHref ? (
          <Link href={homeHref} className="flex min-w-0 items-center gap-3">
            {logo}
            {brandName}
          </Link>
        ) : (
          <div className="flex min-w-0 items-center gap-3">
            {logo}
            {brandName}
          </div>
        )}

        <div className="flex shrink-0 items-center gap-2">
          {canCreateSale && (
            <Link
              href={NEW_SALE_HREF}
              className="flex h-11 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/25 active:scale-95"
            >
              <Plus className="size-4" />
              Sale
            </Link>
          )}

          <button
            type="button"
            onClick={() => setIsMobileOpen(true)}
            aria-label="Open menu"
            aria-expanded={isMobileOpen}
            className="flex size-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50"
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
          onClick={() => setIsMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-[transform,visibility] duration-200 lg:translate-x-0 ${
          isMobileOpen
            ? "translate-x-0 shadow-2xl lg:shadow-none"
            : "-translate-x-full max-lg:invisible"
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-4">
          {homeHref ? (
            <Link
              href={homeHref}
              onClick={closeMenu}
              className="flex min-w-0 items-center gap-3"
            >
              {logo}
              {brandName}
            </Link>
          ) : (
            <div className="flex min-w-0 items-center gap-3">
              {logo}
              {brandName}
            </div>
          )}

          <button
            type="button"
            onClick={closeMenu}
            aria-label="Close sidebar"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="size-4" />
          </button>
        </div>

        {canCreateSale && (
          <div className="shrink-0 px-3 pt-3">
            <Link
              href={NEW_SALE_HREF}
              onClick={closeMenu}
              className="flex h-12 items-center justify-center gap-2 rounded-lg bg-indigo-600 text-[15px] font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              <ScanBarcode className="size-5" />
              New sale
            </Link>
          </div>
        )}

        <nav
          aria-label="Main"
          className="flex-1 overflow-y-auto overscroll-contain px-3 py-2"
        >
          {menu.map((group) => (
            <div key={group.key} className="py-1">
              <p className="px-3 pb-1 pt-2 text-xs font-semibold text-slate-400">
                {group.title}
              </p>

              <ul>
                {group.items.map((item) => {
                  const active = isActive(item.href);
                  const Icon = item.icon;

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={closeMenu}
                        aria-current={active ? "page" : undefined}
                        className={`flex h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors lg:h-9 ${
                          active
                            ? "bg-indigo-50 font-semibold text-indigo-700"
                            : "font-medium text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <Icon
                          className={`size-[18px] shrink-0 ${
                            active ? "text-indigo-600" : "text-slate-400"
                          }`}
                        />
                        <span className="truncate">{item.title}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          {menu.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-slate-500">
              No pages available. Ask your Shop Admin for access.
            </p>
          )}
        </nav>
      </aside>
    </>
  );
}