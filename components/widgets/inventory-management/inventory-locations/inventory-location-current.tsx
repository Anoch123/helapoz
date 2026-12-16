
import type {
  InventoryLocation,
  ManagedInventoryLocation,
} from "@/lib/types/helper.type";

import { formatDate, typeLabel } from "@/lib/utils/helper-functions";

import { IconSVG, TypeIcon } from "@/components/widgets/layouts/page-kit";

interface InventoryLocationCurrentProps {
  activeLocation: InventoryLocation | null;
  selectedDetails: ManagedInventoryLocation | null;
}

export function InventoryLocationCurrent({
  activeLocation,
  selectedDetails,
}: InventoryLocationCurrentProps) {
  if (!activeLocation) {
    return (
      <section
        aria-label="Your selected location"
        className="flex items-start gap-4 rounded-2xl border border-dashed border-destructive/40 bg-destructive/5 p-6"
      >
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <IconSVG>
            <path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11Z" />
            <circle cx="12" cy="10" r="2.5" />
          </IconSVG>
        </div>

        <div>
          <p className="font-semibold text-destructive">
            No location selected
          </p>

          <p className="mt-1 text-sm text-muted-foreground">
            Choose an active inventory location from the top bar to start
            working.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Your selected location"
      className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-green-500 p-6 text-white shadow-lg ring-1 ring-emerald-400/40 md:p-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-white/10 blur-sm"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 right-40 size-60 rounded-full bg-white/[0.06]"
      />

      <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start gap-5">
          <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 shadow-inner ring-1 ring-white/25 backdrop-blur-md md:size-20">
            <TypeIcon
              type={selectedDetails?.locationType ?? "STORE"}
            />
          </div>

          <div className="min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium ring-1 ring-white/25">
              <span className="size-2 rounded-full bg-lime-200" />
              Currently selected
            </span>

            <h2 className="mt-3 truncate text-2xl font-semibold tracking-tight md:text-4xl">
              {activeLocation.name}
            </h2>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-black/20 px-2 py-0.5 font-mono text-xs">
                {activeLocation.locationCode || "No code"}
              </span>

              {selectedDetails?.isDefault && (
                <span className="rounded-md bg-white/20 px-2 py-0.5 text-xs font-medium">
                  Shop default
                </span>
              )}
            </div>

            <p className="mt-4 max-w-md text-sm text-white/85">
              This is your working location from the top bar. Changing it
              does not change the shop default.
            </p>
          </div>
        </div>

        {selectedDetails && (
          <dl className="grid shrink-0 grid-cols-3 gap-3 text-sm lg:w-[26rem]">
            <div className="rounded-xl bg-white/12 p-3 ring-1 ring-white/20">
              <dt className="text-xs text-white/75">Type</dt>
              <dd className="mt-1 font-semibold">
                {typeLabel(selectedDetails.locationType)}
              </dd>
            </div>

            <div className="rounded-xl bg-white/12 p-3 ring-1 ring-white/20">
              <dt className="text-xs text-white/75">Negative stock</dt>
              <dd className="mt-1 font-semibold">
                {selectedDetails.allowNegativeStock
                  ? "Allowed"
                  : "Not allowed"}
              </dd>
            </div>

            <div className="rounded-xl bg-white/12 p-3 ring-1 ring-white/20">
              <dt className="text-xs text-white/75">Created</dt>
              <dd className="mt-1 font-semibold">
                {formatDate(selectedDetails.createdAt)}
              </dd>
            </div>
          </dl>
        )}
      </div>
    </section>
  );
}
