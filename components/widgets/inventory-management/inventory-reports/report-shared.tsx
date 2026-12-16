
"use client";

import { inputClass, secondaryButton } from "@/lib/constants/helper-constants";
import type { ReactNode } from "react";
import { IconSVG } from "../../layouts/page-kit";
import { Inbox, LucideIcon } from "lucide-react";
import { Input } from "@/components/ui/input";

export function SkeletonRows({ columns }: { columns: number }) {
  return (
    <>
      {[0, 1, 2, 3, 4].map((row) => (
        <tr key={row} className="border-t">
          {Array.from({ length: columns }).map((_, cell) => (
            <td key={cell} className="px-4 py-4">
              <div
                className={`h-4 animate-pulse rounded bg-muted ${
                  cell === 0 ? "w-40" : "w-16"
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
    </div>
  );
}

export function SearchInput({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative">
      <IconSVG className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </IconSVG>
      <Input
        id={id}
        type="search"
        maxLength={100}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Product, variant, SKU or barcode"
        className={`${inputClass} pl-9`}
      />
    </div>
  );
}

export function Pagination({
  page,
  total,
  limit,
  loading,
  onPageChange,
}: {
  page: number;
  total: number;
  limit: number;
  loading?: boolean;
  onPageChange: (page: number) => void;
}) {
  const totalPages = Math.ceil(total / limit);

  return (
    <div className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-center text-sm text-muted-foreground sm:text-left">
        Page {page} of {Math.max(totalPages, 1)}
        {" · "}
        {total} items
      </p>

      <div className="flex w-full items-center gap-2 sm:w-auto">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1 || loading}
          className={secondaryButton}
        >
          Previous
        </button>

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages || loading || totalPages === 0}
          className={secondaryButton}
        >
          Next
        </button>
      </div>
    </div>
  );
}

export function CodeChip({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
      {children}
    </span>
  );
}

export function DetailsButton({
  onClick,
  label,
}: {
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium text-emerald-700 hover:bg-emerald-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:text-emerald-400"
    >
      <IconSVG className="size-4">
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
      </IconSVG>
      Details
    </button>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-56 flex-col items-center justify-center gap-3 p-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-6" />
      </span>

      <div className="max-w-md">
        <p className="font-medium">{title}</p>

        {description && (
          <p className="mt-1 text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}