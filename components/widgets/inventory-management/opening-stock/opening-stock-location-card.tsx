"use client";

import { MapPin } from "lucide-react";

interface OpeningStockLocationCardProps {
  name: string;
  locationCode: string;
}

export function OpeningStockLocationCard({
  name,
  locationCode,
}: OpeningStockLocationCardProps) {
  return (
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-green-500 p-5 text-white shadow-lg ring-1 ring-emerald-400/40">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-14 size-44 rounded-full bg-white/10"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:20px_20px]"
      />

      <div className="relative">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium ring-1 ring-white/25 backdrop-blur-md">
          <span className="size-2 rounded-full bg-lime-200" />
          Recording stock at
        </span>

        <div className="mt-3 flex items-start gap-2">
          <MapPin className="mt-1 size-5 shrink-0 text-white/80" />

          <p className="text-xl font-semibold tracking-tight">{name}</p>
        </div>

        <span className="mt-2 inline-block rounded-md bg-black/20 px-2 py-0.5 font-mono text-xs">
          {locationCode}
        </span>
      </div>
    </section>
  );
}