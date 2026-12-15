
"use client";

import { LocationType } from "@/lib/types/helper.type";
import type { FormEvent } from "react";
import { InventoryLocationBanner } from "../widgets/inventory-management/inventory-locations/inventory-location-banner";
import { LOCATION_TYPES } from "@/lib/constants/helper-constants";

const inputClass =
  "w-full rounded-md border bg-background px-3 py-2 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/30 disabled:opacity-60";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

export function InventoryLocationFormDialog({
  open,
  editing,
  locationCode,
  name,
  description,
  locationType,
  allowNegativeStock,
  isSubmitting,
  error,
  onLocationCodeChange,
  onNameChange,
  onDescriptionChange,
  onLocationTypeChange,
  onAllowNegativeStockChange,
  onSubmit,
  onClose,
}: {
  open: boolean;
  editing: boolean;
  locationCode: string;
  name: string;
  description: string;
  locationType: LocationType;
  allowNegativeStock: boolean;
  isSubmitting: boolean;
  error: string | null;
  onLocationCodeChange: (value: string) => void;
  onNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onLocationTypeChange: (value: LocationType) => void;
  onAllowNegativeStockChange: (value: boolean) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-form-title"
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border bg-background shadow-xl sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b px-5 py-4 sm:px-6">
          <div>
            <h2 id="location-form-title" className="text-lg font-semibold">
              {editing ? "Edit location" : "Add inventory location"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {editing
                ? "Update the details below. The location code cannot be changed."
                : "Additional locations may require payment before they become active. Prices come from your platform pricing."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close"
            className="rounded-md p-2 text-muted-foreground hover:bg-muted disabled:opacity-50"
          >
            ×
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-5 p-5 sm:p-6">
          {error && <InventoryLocationBanner tone="error">{error}</InventoryLocationBanner>}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="locationCode" className="text-sm font-medium">
                Location code
              </label>
              {editing ? (
                <div className="rounded-md border bg-muted/40 px-3 py-2 font-mono text-sm text-muted-foreground">
                  {locationCode}
                </div>
              ) : (
                <input
                  id="locationCode"
                  value={locationCode}
                  onChange={(event) => onLocationCodeChange(event.target.value)}
                  maxLength={50}
                  required
                  autoFocus
                  placeholder="e.g. STORE-002"
                  className={`${inputClass} font-mono`}
                />
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="locationName" className="text-sm font-medium">
                Location name
              </label>
              <input
                id="locationName"
                value={name}
                onChange={(event) => onNameChange(event.target.value)}
                maxLength={150}
                required
                autoFocus={editing}
                placeholder="e.g. Negombo Branch"
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="locationType" className="text-sm font-medium">
                Location type
              </label>
              <select
                id="locationType"
                value={locationType}
                onChange={(event) => onLocationTypeChange(event.target.value as LocationType)}
                className={inputClass}
              >
                {LOCATION_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="locationDescription" className="text-sm font-medium">
                Description <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <textarea
                id="locationDescription"
                value={description}
                onChange={(event) => onDescriptionChange(event.target.value)}
                maxLength={1000}
                rows={3}
                placeholder="What is this location used for?"
                className={`${inputClass} resize-none`}
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 hover:bg-muted/40">
            <input
              type="checkbox"
              checked={allowNegativeStock}
              onChange={(event) => onAllowNegativeStockChange(event.target.checked)}
              className="mt-0.5 size-4 rounded border accent-primary"
            />
            <span className="text-sm">
              <span className="font-medium">Allow negative stock</span>
              <span className="mt-0.5 block text-muted-foreground">
                Let sales go through even when recorded stock at this location reaches zero.
              </span>
            </span>
          </label>

          <div className="flex flex-col-reverse gap-2 border-t pt-5 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} disabled={isSubmitting} className={secondaryButton}>
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className={primaryButton}>
              {isSubmitting ? "Saving..." : editing ? "Save changes" : "Create location"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
