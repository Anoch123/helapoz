
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import { createStockTransferSchema } from "@/lib/validations/stock-transfer.schema";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { StockTransferLocation } from "@/lib/types/helper.type";

type CreateTransferDialogInput = {
  sourceLocationId: string;
  destinationLocationId: string;
  notes?: string | null;
};

type FieldErrors = {
  sourceLocationId?: string;
  destinationLocationId?: string;
  notes?: string;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeLocationId: string | null;
  activeLocationName: string | null;
  locations: StockTransferLocation[];
  loading: boolean;
  submitting: boolean;
  onSubmit: (
    input: CreateTransferDialogInput,
  ) => Promise<{ success: boolean; error?: string }>;
};

export function CreateStockTransferDialog({
  open,
  onOpenChange,
  activeLocationId,
  locations,
  loading,
  submitting,
  onSubmit,
}: Props) {
  const [sourceLocationId, setSourceLocationId] = useState(
    activeLocationId ?? "",
  );

  const [destinationLocationId, setDestinationLocationId] = useState("");
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const source = locations.find(
    (location) => location.id === sourceLocationId,
  );

  const destination = locations.find(
    (location) => location.id === destinationLocationId,
  );

  function locationLabel(location: StockTransferLocation) {
    return `${location.name}${location.is_default ? " (Default)" : ""}`;
  }

  function clearFieldError(field: keyof FieldErrors) {
    setFieldErrors((previous) => ({
      ...previous,
      [field]: undefined,
    }));
  }

  // Keep the source location synchronized with the active top-bar location.
  useEffect(() => {
    if (!open) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSourceLocationId(activeLocationId ?? "");
    setDestinationLocationId("");
    setNotes("");
    setFieldErrors({});
  }, [open, activeLocationId]);

  function handleOpenChange(nextOpen: boolean) {
    if (submitting) return;

    if (!nextOpen) {
      setSourceLocationId(activeLocationId ?? "");
      setDestinationLocationId("");
      setNotes("");
      setFieldErrors({});
    }

    onOpenChange(nextOpen);
  }

  function handleDestinationChange(value: string) {
    setDestinationLocationId(value);
    clearFieldError("destinationLocationId");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validation = createStockTransferSchema.safeParse({
      sourceLocationId,
      destinationLocationId,
      notes,
    });

    if (!validation.success) {
      const errors: FieldErrors = {};

      validation.error.issues.forEach((issue) => {
        const field = issue.path[0] as keyof FieldErrors;

        if (!errors[field]) {
          errors[field] = issue.message;
        }
      });

      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});

    const result = await onSubmit({
      ...validation.data,
      notes: validation.data.notes || null,
    });

    if (result.success) {
      setSourceLocationId(activeLocationId ?? "");
      setDestinationLocationId("");
      setNotes("");
      setFieldErrors({});
      onOpenChange(false);
    }
  }

  const canSubmit =
    !submitting &&
    !loading &&
    locations.length >= 2;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create stock transfer</DialogTitle>

          <DialogDescription>
            Create a draft transfer from your currently selected inventory
            location to another active location. You can add products before
            shipping it.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* SOURCE LOCATION */}
          <div className="space-y-2">
            <Label htmlFor="source-location">
              From (source location)
            </Label>

            <Select
              value={sourceLocationId}
              disabled
            >
              <SelectTrigger
                id="source-location"
                className={`w-full ${
                  fieldErrors.sourceLocationId
                    ? "border-destructive focus:ring-destructive"
                    : ""
                }`}
                aria-invalid={Boolean(fieldErrors.sourceLocationId)}
              >
                <SelectValue placeholder="No active location selected">
                  {source ? locationLabel(source) : undefined}
                </SelectValue>
              </SelectTrigger>

              <SelectContent>
                {source && (
                  <SelectItem value={source.id}>
                    {locationLabel(source)}
                  </SelectItem>
                )}
              </SelectContent>
            </Select>

            {fieldErrors.sourceLocationId && (
              <p className="text-sm text-destructive">
                {fieldErrors.sourceLocationId}
              </p>
            )}

            <p className="text-xs text-muted-foreground">
              This is your currently selected top-bar inventory location.
            </p>
          </div>

          {/* TRANSFER DIRECTION */}
          <div className="flex justify-center" aria-hidden="true">
            <span className="flex size-8 items-center justify-center rounded-full border bg-card text-muted-foreground">
              <svg
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 5v14" />
                <path d="m6 13 6 6 6-6" />
              </svg>
            </span>
          </div>

          {/* DESTINATION LOCATION */}
          <div className="space-y-2">
            <Label htmlFor="destination-location">
              To (destination location)
            </Label>

            <Select
              value={destinationLocationId}
              onValueChange={(value) =>
                handleDestinationChange(value ?? "")
              }
              disabled={loading || submitting || !sourceLocationId}
            >
              <SelectTrigger
                id="destination-location"
                className={`w-full ${
                  fieldErrors.destinationLocationId
                    ? "border-destructive focus:ring-destructive"
                    : ""
                }`}
                aria-invalid={Boolean(fieldErrors.destinationLocationId)}
              >
                <SelectValue placeholder="Select destination location">
                  {destination ? locationLabel(destination) : undefined}
                </SelectValue>
              </SelectTrigger>

              <SelectContent>
                {locations
                  .filter(
                    (location) => location.id !== sourceLocationId,
                  )
                  .map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      {locationLabel(location)}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>

            {fieldErrors.destinationLocationId && (
              <p className="text-sm text-destructive">
                {fieldErrors.destinationLocationId}
              </p>
            )}
          </div>

          {/* NOTES */}
          <div className="space-y-1.5">
            <Label htmlFor="transfer-notes">
              Notes{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </Label>

            <Textarea
              id="transfer-notes"
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value);
                clearFieldError("notes");
              }}
              rows={3}
              maxLength={1000}
              disabled={submitting}
              placeholder="Additional transfer information..."
              className={`resize-none ${
                fieldErrors.notes
                  ? "border-destructive focus-visible:ring-destructive"
                  : ""
              }`}
              aria-invalid={Boolean(fieldErrors.notes)}
            />

            {fieldErrors.notes && (
              <p className="text-sm text-destructive">
                {fieldErrors.notes}
              </p>
            )}

            <p className="text-right text-xs tabular-nums text-muted-foreground">
              {notes.length}/1000
            </p>
          </div>

          {/* LOCATION VALIDATION */}
          {!loading && !sourceLocationId && (
            <Alert className="border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300">
              <AlertDescription className="text-inherit">
                Please select an active inventory location from the top bar
                before creating a transfer.
              </AlertDescription>
            </Alert>
          )}

          {locations.length < 2 && !loading && (
            <Alert className="border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300">
              <AlertDescription className="text-inherit">
                At least two active inventory locations are required to create
                a transfer.
              </AlertDescription>
            </Alert>
          )}

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              onClick={() => handleOpenChange(false)}
              disabled={submitting}
              variant="outline"
            >
              Cancel
            </Button>

            <Button type="submit" disabled={!canSubmit}>
              {submitting ? "Creating..." : "Create draft"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
