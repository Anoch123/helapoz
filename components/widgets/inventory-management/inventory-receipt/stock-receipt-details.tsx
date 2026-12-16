
"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { inputClass } from "@/lib/constants/helper-constants";

type StockReceiptDetailsProps = {
  referenceType: string;
  referenceId: string;
  notes: string;
  disabled?: boolean;
  onReferenceTypeChange: (value: string) => void;
  onReferenceIdChange: (value: string) => void;
  onNotesChange: (value: string) => void;
};

export function StockReceiptDetails({
  referenceType,
  referenceId,
  notes,
  disabled = false,
  onReferenceTypeChange,
  onReferenceIdChange,
  onNotesChange,
}: StockReceiptDetailsProps) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="receipt-reference-type"
            className="text-sm font-medium"
          >
            Reference type
          </label>

          <Input
            id="receipt-reference-type"
            value={referenceType}
            onChange={(event) =>
              onReferenceTypeChange(event.target.value)
            }
            maxLength={100}
            disabled={disabled}
            placeholder="e.g. MANUAL_RECEIPT"
            className={`${inputClass} font-mono`}
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="receipt-reference-id"
            className="text-sm font-medium"
          >
            Reference ID
          </label>

          <Input
            id="receipt-reference-id"
            value={referenceId}
            onChange={(event) =>
              onReferenceIdChange(event.target.value)
            }
            maxLength={36}
            disabled={disabled}
            placeholder="UUID"
            className={`${inputClass} font-mono`}
          />
        </div>
      </div>

      <div className="mt-4 space-y-1.5">
        <label
          htmlFor="receipt-notes"
          className="text-sm font-medium"
        >
          Notes
        </label>

        <Textarea
          id="receipt-notes"
          value={notes}
          onChange={(event) => onNotesChange(event.target.value)}
          rows={3}
          maxLength={1000}
          disabled={disabled}
          placeholder="e.g. Delivered by Acme Supplies, invoice 1042"
          className={`${inputClass} resize-none`}
        />

        <p className="text-right text-xs tabular-nums text-muted-foreground">
          {notes.length}/1000
        </p>
      </div>
    </>
  );
}
