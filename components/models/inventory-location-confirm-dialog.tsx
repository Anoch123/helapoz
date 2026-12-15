
"use client";

import { ManagedInventoryLocation } from "@/lib/types/helper.type";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50";

const primaryButton =
  "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50";

export function InventoryLocationConfirmDialog({
  kind,
  location,
  isSubmitting,
  onConfirm,
  onClose,
}: {
  kind: "archive" | "default" | null;
  location: ManagedInventoryLocation | null;
  isSubmitting: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  if (!kind || !location) return null;

  const isArchive = kind === "archive";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="location-confirm-title"
        className="w-full max-w-lg rounded-t-2xl border bg-background shadow-xl sm:rounded-2xl"
      >
        <div className="p-5 sm:p-6">
          <h2 id="location-confirm-title" className="text-lg font-semibold">
            {isArchive
              ? `Archive "${location.name}"?`
              : `Make "${location.name}" the shop default?`}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {isArchive
              ? "Users working at this location will be switched to an available location. You can reactivate it later."
              : "This changes the shop-wide default, not just your current working location."}
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t p-5 sm:flex-row sm:justify-end sm:px-6">
          <button type="button" onClick={onClose} disabled={isSubmitting} className={secondaryButton}>
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className={
              isArchive
                ? "inline-flex items-center justify-center rounded-md bg-destructive px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
                : primaryButton
            }
          >
            {isSubmitting ? "Working..." : isArchive ? "Archive location" : "Make default"}
          </button>
        </div>
      </div>
    </div>
  );
}
