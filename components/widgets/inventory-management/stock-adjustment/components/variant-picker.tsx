"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import { IconSVG } from "@/components/widgets/layouts/page-kit";

import { MAX_VISIBLE_VARIANTS } from "@/lib/constants/helper-constants";
// Minimal shape the picker needs, so any variant type with these fields works
export type PickerVariant = {
  id: string;
  itemName: string;
  variantName: string;
  sku?: string | null;
  baseUnit?: { name: string; symbol: string } | null;
};

type Props<T extends PickerVariant> = {
  variants: T[];
  value: string;
  disabled?: boolean;
  onChange: (id: string) => void;
};

export default function VariantPicker<T extends PickerVariant>({
  variants,
  value,
  disabled,
  onChange,
}: Props<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selected = variants.find((variant) => variant.id === value);

  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();

    if (!term) return variants;

    return variants.filter((variant) =>
      `${variant.itemName} ${variant.variantName} ${variant.sku ?? ""}`
        .toLowerCase()
        .includes(term),
    );
  }, [variants, query]);

  const visible = matches.slice(0, MAX_VISIBLE_VARIANTS);

  function close(returnFocus = true) {
    setOpen(false);
    setQuery("");
    setActiveIndex(0);

    if (returnFocus) {
      triggerRef.current?.focus();
    }
  }

  function choose(id: string) {
    onChange(id);
    close();
  }

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        close(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [open]);

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  function handleSearchKeyDown(
    event: React.KeyboardEvent<HTMLInputElement>,
  ) {
    if (event.key === "ArrowDown") {
      event.preventDefault();

      setActiveIndex((index) =>
        Math.min(index + 1, visible.length - 1),
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();

      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();

      if (visible[activeIndex]) {
        choose(visible[activeIndex].id);
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  }

  return (
    <div ref={rootRef} className="relative">
        <button
          ref={triggerRef}
          id="adjustment-variant"
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls="adjustment-variant-list"
          disabled={disabled}
        onClick={() => {
          setActiveIndex(0);
          setOpen((current) => !current);
        }}
        className={`flex min-h-11 w-full items-center gap-3 rounded-md border bg-background px-3 py-2 text-left text-sm shadow-xs transition focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 ${
          open ? "border-emerald-600" : ""
        }`}
      >
        {selected ? (
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">
              {selected.itemName}
              <span className="font-normal text-muted-foreground">
                {" "}
                — {selected.variantName}
              </span>
            </span>

            <span className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
              {selected.sku && (
                <span className="rounded bg-muted px-1.5 py-0.5 font-mono">
                  {selected.sku}
                </span>
              )}

              {selected.baseUnit !== undefined && (
                <span>
                  {selected.baseUnit
                    ? `Counted in ${selected.baseUnit.name} (${selected.baseUnit.symbol})`
                    : "Base unit unavailable"}
                </span>
              )}
            </span>
          </span>
        ) : (
          <span className="flex-1 text-muted-foreground">
            Select product
          </span>
        )}

        <IconSVG
          className={`size-4 shrink-0 text-muted-foreground transition ${
            open ? "rotate-180" : ""
          }`}
        >
          <path d="m6 9 6 6 6-6" />
        </IconSVG>
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg">
          <div className="relative border-b">
            <IconSVG className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </IconSVG>

            <Input
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search product, variant or SKU"
              autoComplete="off"
              aria-label="Search products"
              className="h-11 rounded-none border-0 pl-9 shadow-none focus-visible:ring-0"
            />
          </div>

          <ul
            ref={listRef}
            id="adjustment-variant-list"
            role="listbox"
            className="max-h-64 overflow-y-auto p-1"
          >
            {visible.length === 0 ? (
              <li className="px-4 py-8 text-center text-sm text-muted-foreground">
                No products match &ldquo;{query.trim()}&rdquo;
              </li>
            ) : (
              visible.map((variant, index) => (
                <li
                  key={variant.id}
                  role="option"
                  aria-selected={variant.id === value}
                  data-index={index}
                >
                  <button
                    type="button"
                    onClick={() => choose(variant.id)}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition ${
                      index === activeIndex ? "bg-muted" : ""
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {variant.itemName}
                      </p>

                      <p className="truncate text-xs text-muted-foreground">
                        {variant.variantName}
                      </p>
                    </div>

                    {variant.sku && (
                      <span className="shrink-0 rounded bg-background px-1.5 py-0.5 font-mono text-xs text-muted-foreground ring-1 ring-border">
                        {variant.sku}
                      </span>
                    )}
                  </button>
                </li>
              ))
            )}
          </ul>

          {matches.length > MAX_VISIBLE_VARIANTS && (
            <p className="border-t bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              Showing {MAX_VISIBLE_VARIANTS} of {matches.length}. Type to
              narrow the list.
            </p>
          )}
        </div>
      )}
    </div>
  );
}