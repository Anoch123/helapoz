"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Loader2,
  MapPin,
  Search,
} from "lucide-react";

import {
  useCurrentUser,
  useUpdateCurrentUser,
} from "@/hooks/use-current-user";

import { useInventoryLocations } from "@/hooks/use-inventory-locations";

const SEARCH_THRESHOLD = 6;

export default function InventoryLocationSelector({
  align = "left",
}: {
  /** Which edge of the trigger the dropdown lines up with. */
  align?: "left" | "right";
}) {
  const user = useCurrentUser();
  const updateUser = useUpdateCurrentUser();

  const { locations, loading, error, updateActiveLocation } =
    useInventoryLocations();

  const [isSaving, setIsSaving] = useState(false);
  const [isReloading, setIsReloading] = useState(false);
  const [changeError, setChangeError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const containerRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const activeLocation = user.activeInventoryLocation;
  const displayError = changeError ?? error;
  const disabled =
    loading || isSaving || isReloading || locations.length === 0;

  const filteredLocations = useMemo(() => {
    const term = query.trim().toLowerCase();

    if (!term) return locations;

    return locations.filter(
      (location) =>
        location.name.toLowerCase().includes(term) ||
        location.locationCode.toLowerCase().includes(term),
    );
  }, [locations, query]);

  // Close on outside click and on Escape.
  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Reset the search each time the menu closes.
  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  async function handleLocationChange(locationId: string): Promise<boolean> {
    if (!locationId || locationId === activeLocation?.id || isSaving) {
      return true;
    }

    try {
      setIsSaving(true);
      setChangeError(null);

      const selectedLocation = await updateActiveLocation(locationId);

      updateUser({
        ...user,
        activeInventoryLocation: selectedLocation,
      });

      // Reload so every page reloads its data for the new location.
      setIsReloading(true);
      window.location.reload();

      return true;
    } catch (err) {
      setChangeError(
        err instanceof Error
          ? err.message
          : "Unable to change inventory location.",
      );

      return false;
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSelect(locationId: string) {
    const success = await handleLocationChange(locationId);

    // Keep the menu open on failure so the error is visible.
    if (success) setOpen(false);
  }

  return (
    <div ref={containerRef} className="relative">
      {/* TRIGGER */}
      <button
        type="button"
        aria-label="Active inventory location"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        title={displayError ?? undefined}
        className={`group flex max-w-[260px] items-center gap-2.5 rounded-xl border bg-background py-1.5 pl-1.5 pr-3 text-left outline-none transition hover:bg-muted focus-visible:ring-2 focus-visible:ring-emerald-600/40 disabled:cursor-not-allowed disabled:opacity-60 ${
          displayError
            ? "border-destructive/50"
            : open
              ? "border-emerald-600"
              : "border-border"
        }`}
      >
        <span
          className={`relative flex size-8 shrink-0 items-center justify-center rounded-lg ${
            activeLocation
              ? "bg-emerald-600 text-white"
              : "bg-muted text-muted-foreground"
          }`}
        >
          <MapPin className="size-4" />

          {displayError && (
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-background bg-destructive"
            />
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="hidden text-[10px] font-medium uppercase leading-none tracking-wide text-muted-foreground sm:block">
            Working location
          </span>
          <span className="block truncate text-sm font-semibold leading-tight sm:mt-0.5">
            {activeLocation?.name ?? "No location selected"}
          </span>
        </span>

        {loading || isSaving || isReloading ? (
          <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" />
        ) : (
          <ChevronDown
            className={`size-4 shrink-0 text-muted-foreground transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        )}
      </button>

      {/* MENU */}
      {open && (
        <div
          className={`absolute top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border bg-background shadow-xl ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <div className="border-b px-4 py-3">
            <p className="text-sm font-semibold">Inventory location</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Choose where you are working. This does not change the shop
              default.
            </p>
          </div>

          {displayError && (
            <div
              role="alert"
              className="flex items-start gap-2 border-b border-destructive/20 bg-destructive/5 px-4 py-2.5 text-xs text-destructive"
            >
              <AlertCircle className="mt-px size-3.5 shrink-0" />
              <p className="min-w-0 flex-1">{displayError}</p>
            </div>
          )}

          {locations.length > SEARCH_THRESHOLD && (
            <div className="border-b p-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search locations"
                  aria-label="Search locations"
                  autoFocus
                  className="w-full rounded-md border bg-background py-1.5 pl-8 pr-3 text-sm outline-none placeholder:text-muted-foreground/70 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/25"
                />
              </div>
            </div>
          )}

          <ul
            id={listId}
            role="listbox"
            aria-label="Inventory locations"
            className="max-h-72 overflow-y-auto p-1.5"
          >
            {filteredLocations.length === 0 ? (
              <li className="px-3 py-8 text-center text-sm text-muted-foreground">
                {locations.length === 0
                  ? "No active locations available."
                  : "No locations match your search."}
              </li>
            ) : (
              filteredLocations.map((location) => {
                const selected = location.id === activeLocation?.id;

                return (
                  <li key={location.id} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      onClick={() => void handleSelect(location.id)}
                      disabled={isSaving}
                      className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:cursor-not-allowed disabled:opacity-60 ${
                        selected
                          ? "bg-emerald-500/10"
                          : "hover:bg-muted"
                      }`}
                    >
                      <span
                        className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
                          selected
                            ? "bg-emerald-600 text-white"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        <MapPin className="size-4" />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {location.name}
                        </span>
                        <span className="mt-0.5 inline-block rounded bg-muted px-1.5 font-mono text-[11px] text-muted-foreground">
                          {location.locationCode}
                        </span>
                      </span>

                      {selected && (
                        <Check className="size-4 shrink-0 text-emerald-600" />
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}