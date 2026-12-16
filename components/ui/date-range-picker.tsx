"use client";

import { useEffect, useRef, useState } from "react";
import { IconSVG } from "../widgets/layouts/page-kit";

type Range = { fromDate: string; toDate: string };

type Props = Range & {
  invalid?: boolean;
  onChange: (range: Range) => void;
};

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

// Local-time "YYYY-MM-DD". toISOString() would shift the day in UTC+ zones.
function toKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function fromKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function shortDate(key: string) {
  return fromKey(key).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function getRangeLabel({ fromDate, toDate }: Range) {
  if (fromDate && toDate) {
    return fromDate === toDate
      ? shortDate(fromDate)
      : `${shortDate(fromDate)} – ${shortDate(toDate)}`;
  }
  if (fromDate) return `From ${shortDate(fromDate)}`;
  if (toDate) return `Until ${shortDate(toDate)}`;
  return "Any date";
}

function getPresets(): (Range & { label: string })[] {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysAgo = (days: number) =>
    toKey(new Date(year, month, now.getDate() - days));
  const today = toKey(now);

  return [
    { label: "Today", fromDate: today, toDate: today },
    { label: "Last 7 days", fromDate: daysAgo(6), toDate: today },
    { label: "Last 30 days", fromDate: daysAgo(29), toDate: today },
    {
      label: "This month",
      fromDate: toKey(new Date(year, month, 1)),
      toDate: today,
    },
    {
      label: "Last month",
      fromDate: toKey(new Date(year, month - 1, 1)),
      toDate: toKey(new Date(year, month, 0)),
    },
  ];
}

export function DateRangePicker({
  fromDate,
  toDate,
  invalid,
  onChange,
}: Props) {
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState("");
  const [view, setView] = useState(() => new Date());
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointer(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    }

    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  function toggle() {
    if (!open) {
      setStart("");
      setView(fromDate ? fromKey(fromDate) : new Date());
    }
    setOpen(!open);
  }

  function commit(range: Range) {
    onChange(range);
    setStart("");
    setOpen(false);
    triggerRef.current?.focus();
  }

  function pick(key: string) {
    if (!start) {
      setStart(key);
      return;
    }
    commit(
      key < start
        ? { fromDate: key, toDate: start }
        : { fromDate: start, toDate: key },
    );
  }

  const year = view.getFullYear();
  const month = view.getMonth();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = toKey(new Date());

  const rangeStart = start || fromDate;
  const rangeEnd = start ? "" : toDate;

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`flex h-10 w-full items-center gap-2 rounded-lg border bg-background px-3 text-sm transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          invalid ? "border-destructive" : ""
        }`}
      >
        <IconSVG className="size-4 text-muted-foreground">
          <path d="M8 2v4M16 2v4M3 10h18" />
          <rect x="3" y="4" width="18" height="17" rx="2" />
        </IconSVG>
        <span className="truncate">{getRangeLabel({ fromDate, toDate })}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose date range"
          className="absolute left-0 top-full z-50 mt-2 flex w-72 flex-col rounded-xl border bg-popover text-popover-foreground shadow-lg sm:left-auto sm:right-0 sm:w-[26rem] sm:flex-row"
        >
          <div className="flex flex-wrap gap-1 border-b p-2 sm:w-32 sm:flex-col sm:flex-nowrap sm:border-b-0 sm:border-r">
            {getPresets().map(({ label, ...range }) => {
              const active =
                range.fromDate === fromDate && range.toDate === toDate;

              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => commit(range)}
                  className={`rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex-1 p-3">
            <div className="mb-2 flex items-center justify-between">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setView(new Date(year, month - 1, 1))}
                className="grid size-8 place-items-center rounded-md hover:bg-muted"
              >
                <IconSVG className="size-4">
                  <path d="m15 18-6-6 6-6" />
                </IconSVG>
              </button>
              <span className="text-sm font-semibold">
                {view.toLocaleDateString("en-GB", {
                  month: "long",
                  year: "numeric",
                })}
              </span>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setView(new Date(year, month + 1, 1))}
                className="grid size-8 place-items-center rounded-md hover:bg-muted"
              >
                <IconSVG className="size-4">
                  <path d="m9 18 6-6-6-6" />
                </IconSVG>
              </button>
            </div>

            <div className="grid grid-cols-7 gap-y-0.5 text-center text-xs">
              {WEEKDAYS.map((day) => (
                <span key={day} className="py-1 text-muted-foreground">
                  {day}
                </span>
              ))}

              {Array.from({ length: offset }, (_, index) => (
                <span key={`blank-${index}`} />
              ))}

              {Array.from({ length: daysInMonth }, (_, index) => {
                const key = toKey(new Date(year, month, index + 1));
                const edge = key === rangeStart || key === rangeEnd;
                const inside =
                  key > rangeStart && key < rangeEnd && !!rangeStart;

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => pick(key)}
                    aria-label={shortDate(key)}
                    aria-pressed={edge}
                    className={`h-8 tabular-nums transition-colors ${
                      edge
                        ? "rounded-md bg-primary font-semibold text-primary-foreground"
                        : inside
                          ? "bg-primary/10"
                          : "rounded-md hover:bg-muted"
                    } ${key === today && !edge ? "font-bold text-primary" : ""}`}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex min-h-7 items-center justify-between gap-2 border-t pt-2 text-xs">
              {start ? (
                <>
                  <button
                    type="button"
                    onClick={() => commit({ fromDate: start, toDate: "" })}
                    className="font-medium text-primary hover:underline"
                  >
                    From {shortDate(start)}
                  </button>
                  <button
                    type="button"
                    onClick={() => commit({ fromDate: "", toDate: start })}
                    className="font-medium text-muted-foreground hover:underline"
                  >
                    Until then
                  </button>
                </>
              ) : (
                <>
                  <span className="text-muted-foreground">
                    Pick a start date
                  </span>
                  {(fromDate || toDate) && (
                    <button
                      type="button"
                      onClick={() => commit({ fromDate: "", toDate: "" })}
                      className="font-medium hover:underline"
                    >
                      Reset
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}