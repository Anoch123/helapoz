"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import type { StockTransferLocation } from "@/hooks/use-stock-transfers";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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

type CreateTransferDialogInput = {
  sourceLocationId: string;
  destinationLocationId: string;
  notes?: string | null;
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
  activeLocationName,
  locations,
  loading,
  submitting,
  onSubmit,
}: Props) {
  const [sourceLocationId, setSourceLocationId] = useState("");
  const [destinationLocationId, setDestinationLocationId] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (open) {
      setSourceLocationId(activeLocationId ?? "");
      setDestinationLocationId("");
      setNotes("");
    }
  }, [open, activeLocationId]);

  const sourceIsDifferentFromActive =
    Boolean(activeLocationId) &&
    Boolean(sourceLocationId) &&
    sourceLocationId !== activeLocationId;

  const source = locations.find((location) => location.id === sourceLocationId);
  const destination = locations.find(
    (location) => location.id === destinationLocationId,
  );

  function locationLabel(location: StockTransferLocation) {
    return `${location.name}${location.is_default ? " (Default)" : ""}`;
  }

  function handleOpenChange(nextOpen: boolean) {
    if (submitting) return;
    onOpenChange(nextOpen);
  }

  function handleSourceChange(value: string) {
    setSourceLocationId(value);

    if (value === destinationLocationId) {
      setDestinationLocationId("");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      !sourceLocationId ||
      !destinationLocationId ||
      sourceLocationId === destinationLocationId
    ) {
      return;
    }

    const result = await onSubmit({
      sourceLocationId,
      destinationLocationId,
      notes: notes.trim() || null,
    });

    if (result.success) {
      onOpenChange(false);
    }
  }

  const canSubmit =
    !submitting &&
    !loading &&
    locations.length >= 2 &&
    Boolean(sourceLocationId) &&
    Boolean(destinationLocationId) &&
    sourceLocationId !== destinationLocationId;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create stock transfer</DialogTitle>
          <DialogDescription>
            Create a draft transfer between two active inventory locations. You
            can add products before shipping it.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* SOURCE LOCATION */}
          <div className="space-y-2">
            <Label htmlFor="source-location">From (source location)</Label>

            <Select
              value={sourceLocationId}
              onValueChange={(value) => handleSourceChange(value ?? "")}
              disabled={loading || submitting}
            >
              <SelectTrigger id="source-location" className="w-full">
                <SelectValue placeholder="Select source location">
                  {source ? locationLabel(source) : undefined}
                </SelectValue>
              </SelectTrigger>

              <SelectContent>
                {locations.map((location) => (
                  <SelectItem key={location.id} value={location.id}>
                    {locationLabel(location)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {sourceIsDifferentFromActive && (
              <Alert className="border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300">
                <AlertTitle>Different source location selected</AlertTitle>
                <AlertDescription className="text-inherit">
                  Your current top-bar location is{" "}
                  <strong>{activeLocationName || "not available"}</strong>, but
                  this transfer will remove stock from{" "}
                  <strong>{source?.name ?? "the selected source"}</strong>.
                  Please verify the source before continuing.
                </AlertDescription>
              </Alert>
            )}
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
              onValueChange={(value) => setDestinationLocationId(value ?? "")}
              disabled={loading || submitting}
            >
              <SelectTrigger id="destination-location" className="w-full">
                <SelectValue placeholder="Select destination location">
                  {destination ? locationLabel(destination) : undefined}
                </SelectValue>
              </SelectTrigger>

              <SelectContent>
                {locations
                  .filter((location) => location.id !== sourceLocationId)
                  .map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      {locationLabel(location)}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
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
              onChange={(event) => setNotes(event.target.value)}
              rows={3}
              maxLength={1000}
              disabled={submitting}
              placeholder="Additional transfer information..."
              className="resize-none"
            />

            <p className="text-right text-xs tabular-nums text-muted-foreground">
              {notes.length}/1000
            </p>
          </div>

          {/* LOCATION VALIDATION */}
          {locations.length < 2 && !loading && (
            <Alert className="border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300">
              <AlertDescription className="text-inherit">
                At least two active inventory locations are required to create a
                transfer.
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