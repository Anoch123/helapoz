"use client";

import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";

interface OpeningStockBannerProps {
  tone: "error" | "success";
  children: ReactNode;
}

export function OpeningStockBanner({
  tone,
  children,
}: OpeningStockBannerProps) {
  const styles =
    tone === "error"
      ? "border-destructive/30 bg-destructive/5 text-destructive"
      : "border-emerald-600/25 bg-emerald-600/5 text-emerald-700 dark:text-emerald-400";

  const Icon = tone === "error" ? AlertCircle : CheckCircle2;

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${styles}`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}