import type { StockTransfer } from "@/hooks/use-stock-transfers";
import { IconSVG } from "../../layouts/page-kit";

function formatDate(value: string | null | undefined) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function StockTransferProgress({
  transfer,
}: {
  transfer: StockTransfer;
}) {
  const cancelled = transfer.status === "CANCELLED";

  const steps = [
    { label: "Created", date: transfer.created_at, done: true },
    {
      label: "Shipped",
      date: transfer.shipped_at,
      done: Boolean(transfer.shipped_at),
    },
    {
      label: "Completed",
      date: transfer.completed_at,
      done: transfer.status === "COMPLETED" || Boolean(transfer.completed_at),
    },
  ];

  const currentIndex = cancelled ? -1 : steps.findIndex((step) => !step.done);

  return (
    <div className="rounded-xl border bg-card p-5">
      <h2 className="text-sm font-semibold">Progress</h2>

      <ol className="mt-4">
        {steps.map((step, index) => {
          const current = index === currentIndex;
          const last = index === steps.length - 1;

          return (
            <li key={step.label} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${
                    step.done
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : current
                        ? "border-emerald-600 bg-background"
                        : "border-muted-foreground/30 bg-background"
                  }`}
                >
                  {step.done && (
                    <IconSVG className="size-3.5">
                      <path d="m5 12.5 4.5 4.5L19 7.5" />
                    </IconSVG>
                  )}
                  {current && (
                    <span className="size-2 rounded-full bg-emerald-600" />
                  )}
                </span>
                {!last && (
                  <span
                    aria-hidden="true"
                    className={`my-1 w-0.5 flex-1 ${
                      step.done ? "bg-emerald-600" : "bg-border"
                    }`}
                  />
                )}
              </div>

              <div className={`min-w-0 ${last ? "" : "pb-5"}`}>
                <p
                  className={`text-sm font-medium leading-6 ${
                    step.done || current ? "" : "text-muted-foreground"
                  }`}
                >
                  {step.label}
                </p>
                <p className="text-xs text-muted-foreground">
                  {step.done
                    ? formatDate(step.date)
                    : current
                      ? "Up next"
                      : "Pending"}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      {cancelled && (
        <p className="mt-4 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
          This transfer was cancelled.
        </p>
      )}

      {transfer.notes && (
        <div className="mt-4 border-t pt-4">
          <p className="text-xs text-muted-foreground">Notes</p>
          <p className="mt-1 whitespace-pre-wrap text-sm">{transfer.notes}</p>
        </div>
      )}
    </div>
  );
}