
"use client";

import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  open: boolean;
  submitting: boolean;
  fieldErrors: {
    reason?: string;
    notes?: string;
  };
  onOpenChange: (open: boolean) => void;
  onClearFieldError: (field: "reason" | "notes") => void;
  onClearErrors: () => void;
  onCreate: (input: {
    reason: string;
    notes: string | null;
  }) => Promise<boolean>;
};

const QUICK_REASONS = [
  "Stock count correction",
  "Damaged goods",
  "Expired items",
  "Loss or theft",
];

function FieldHeader({
  htmlFor,
  label,
  required,
  counter,
}: {
  htmlFor: string;
  label: string;
  required?: boolean;
  counter?: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <label
        htmlFor={htmlFor}
        className="text-sm font-medium leading-none"
      >
        {label}
        {required && (
          <span className="ml-0.5 text-destructive">*</span>
        )}
      </label>

      {counter && (
        <span className="text-xs tabular-nums text-muted-foreground">
          {counter}
        </span>
      )}
    </div>
  );
}

export default function CreateStockAdjustmentDialog({
  open,
  submitting,
  fieldErrors,
  onOpenChange,
  onClearFieldError,
  onClearErrors,
  onCreate,
}: Props) {
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");

  function handleOpenChange(nextOpen: boolean) {
    if (submitting) return;

    if (!nextOpen) {
      onClearErrors();
    }

    onOpenChange(nextOpen);
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (submitting) return;

    const success = await onCreate({
      reason,
      notes: notes || null,
    });

    if (success) {
      setReason("");
      setNotes("");
      onClearErrors();
      onOpenChange(false);
    }
  }

  function handleReasonChange(value: string) {
    setReason(value);
    onClearFieldError("reason");
  }

  function handleNotesChange(value: string) {
    setNotes(value);
    onClearFieldError("notes");
  }

  return (
    <Dialog
      key={open ? "open" : "closed"}
      open={open}
      onOpenChange={handleOpenChange}
    >
      <DialogContent className="left-auto right-0 top-0 flex h-dvh w-full max-w-full translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-y-0 border-r-0 p-0 sm:max-w-md sm:rounded-l-2xl">
        <DialogHeader className="border-b p-6 text-left">
          <DialogTitle className="text-xl">
            New adjustment
          </DialogTitle>

          <DialogDescription>
            Saved as a draft. Your stock changes only when you post it.
          </DialogDescription>
        </DialogHeader>

        <form
          noValidate
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex-1 space-y-6 overflow-y-auto p-6">
            {/* Reason */}
            <div className="space-y-2">
              <FieldHeader
                htmlFor="adjustment-reason"
                label="Reason"
                required
                counter={`${reason.length}/200`}
              />

              <div className="flex flex-wrap gap-2">
                {QUICK_REASONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={reason === option}
                    disabled={submitting}
                    onClick={() => handleReasonChange(option)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition disabled:opacity-50 ${
                      reason === option
                        ? "border-emerald-600 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>

              <Input
                id="adjustment-reason"
                value={reason}
                onChange={(event) =>
                  handleReasonChange(event.target.value)
                }
                maxLength={200}
                autoFocus
                disabled={submitting}
                placeholder="Or write your own"
                aria-invalid={!!fieldErrors.reason}
                className={
                  fieldErrors.reason
                    ? "border-destructive focus-visible:ring-destructive"
                    : ""
                }
              />

              {fieldErrors.reason && (
                <p className="text-sm text-destructive">
                  {fieldErrors.reason}
                </p>
              )}
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <FieldHeader
                htmlFor="adjustment-notes"
                label="Notes"
                counter={`${notes.length}/1000`}
              />

              <Textarea
                id="adjustment-notes"
                value={notes}
                onChange={(event) =>
                  handleNotesChange(event.target.value)
                }
                rows={4}
                maxLength={1000}
                disabled={submitting}
                placeholder="Add any extra information (optional)"
                aria-invalid={!!fieldErrors.notes}
                className={`resize-none ${
                  fieldErrors.notes
                    ? "border-destructive focus-visible:ring-destructive"
                    : ""
                }`}
              />

              {fieldErrors.notes && (
                <p className="text-sm text-destructive">
                  {fieldErrors.notes}
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-3 border-t p-4">
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              disabled={submitting}
              className="inline-flex h-11 items-center justify-center rounded-full border px-5 text-sm font-medium hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-emerald-600 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Creating..." : "Create draft"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
