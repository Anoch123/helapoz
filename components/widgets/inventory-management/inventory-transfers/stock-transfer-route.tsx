import type { StockTransfer } from "@/hooks/use-stock-transfers";
import { IconSVG } from "../../layouts/page-kit";

type Props = {
  transfer: StockTransfer;
  activeLocationId: string;
};

function LocationEnd({
  label,
  name,
  code,
  selected,
}: {
  label: string;
  name?: string;
  code?: string | null;
  selected: boolean;
}) {
  return (
    <div
      className={`min-w-0 flex-1 rounded-xl border p-4 ${
        selected
          ? "border-emerald-500 bg-gradient-to-br from-emerald-500/[0.09] via-card to-card ring-2 ring-emerald-500/20"
          : "bg-card"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{label}</p>
        {selected && (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-xs font-medium text-white">
            <IconSVG className="size-3">
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </IconSVG>
            Selected
          </span>
        )}
      </div>

      <p className="mt-2 truncate text-lg font-semibold">
        {name ?? "Unavailable"}
      </p>

      {code && (
        <span className="mt-1.5 inline-block rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
          {code}
        </span>
      )}
    </div>
  );
}

export function StockTransferRoute({ transfer, activeLocationId }: Props) {
  return (
    <section
      aria-label="Transfer route"
      className="flex flex-col items-stretch gap-3 md:flex-row md:items-center"
    >
      <LocationEnd
        label="From (source)"
        name={transfer.sourceLocation?.name}
        code={transfer.sourceLocation?.location_code}
        selected={activeLocationId === transfer.source_location_id}
      />

      <div
        aria-hidden="true"
        className="flex shrink-0 items-center justify-center text-muted-foreground"
      >
        <span className="flex size-10 items-center justify-center rounded-full border bg-card">
          <IconSVG className="size-5 rotate-90 md:rotate-0">
            <path d="M5 12h14" />
            <path d="m13 6 6 6-6 6" />
          </IconSVG>
        </span>
      </div>

      <LocationEnd
        label="To (destination)"
        name={transfer.destinationLocation?.name}
        code={transfer.destinationLocation?.location_code}
        selected={activeLocationId === transfer.destination_location_id}
      />
    </section>
  );
}