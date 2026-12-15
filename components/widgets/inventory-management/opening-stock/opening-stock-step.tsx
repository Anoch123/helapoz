"use client";

import type { ReactNode } from "react";

interface OpeningStockStepProps {
  number: number;
  title: string;
  hint?: string;
  children: ReactNode;
}

export function OpeningStockStep({
  number,
  title,
  hint,
  children,
}: OpeningStockStepProps) {
  return (
    <section className="flex gap-4">
      <div className="flex flex-col items-center">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white">
          {number}
        </span>
        <span
          aria-hidden="true"
          className="mt-2 w-px flex-1 bg-border last:hidden"
        />
      </div>

      <div className="min-w-0 flex-1 pb-8">
        <h2 className="font-semibold leading-8">{title}</h2>

        {hint && (
          <p className="-mt-1 text-sm text-muted-foreground">{hint}</p>
        )}

        <div className="mt-3">{children}</div>
      </div>
    </section>
  );
}