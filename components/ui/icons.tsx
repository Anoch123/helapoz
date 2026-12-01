import { cn } from "@/lib/utils";
import { initials } from "@/lib/utils/helper-functions";

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/25 to-primary/5 text-sm font-semibold text-primary ring-1 ring-primary/15",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

export function LegendDot({
  className,
  label,
  value,
  loading,
}: {
  className: string;
  label: string;
  value: number;
  loading: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className={cn("size-2.5 shrink-0 rounded-full", className)} />
      <div className="leading-tight">
        <p className="text-xs text-muted-foreground">{label}</p>
        {loading ? (
          <span className="mt-0.5 block h-4 w-8 animate-pulse rounded bg-muted" />
        ) : (
          <p className="text-sm font-semibold tabular-nums">{value}</p>
        )}
      </div>
    </div>
  );
}