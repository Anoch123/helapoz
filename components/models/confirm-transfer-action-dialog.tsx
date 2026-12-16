"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { emeraldButton } from "@/lib/constants/helper-constants";

export type TransferConfirmationAction =
  "REMOVE" | "SHIP" | "RECEIVE" | "CANCEL";

const actionContent: Record<
  TransferConfirmationAction,
  {
    title: string;
    description: string;
    confirmLabel: string;
    destructive?: boolean;
  }
> = {
  REMOVE: {
    title: "Remove this product?",
    description: "This product will be removed from the transfer.",
    confirmLabel: "Remove product",
    destructive: true,
  },
  SHIP: {
    title: "Ship this transfer?",
    description:
      "Stock will be deducted from the source location. You will no longer be able to edit the transfer.",
    confirmLabel: "Ship transfer",
  },
  RECEIVE: {
    title: "Confirm receipt?",
    description: "Stock will be added to the destination location.",
    confirmLabel: "Receive transfer",
  },
  CANCEL: {
    title: "Cancel this draft transfer?",
    description: "This operation cannot be undone.",
    confirmLabel: "Cancel transfer",
    destructive: true,
  },
};

type Props = {
  open: boolean;
  action: TransferConfirmationAction | null;
  itemName?: string;
  submitting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};

export function ConfirmTransferActionDialog({
  open,
  action,
  itemName,
  submitting,
  onOpenChange,
  onConfirm,
}: Props) {
  if (!action) return null;

  const content = actionContent[action];

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!submitting) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{content.title}</DialogTitle>
          <DialogDescription>
            {action === "REMOVE" && itemName
              ? `"${itemName}" will be removed from the transfer.`
              : content.description}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            {action === "CANCEL" ? "Keep draft" : "Cancel"}
          </Button>
          <Button
            type="button"
            variant={content.destructive ? "destructive" : "default"}
            className={content.destructive ? "" : emeraldButton}
            disabled={submitting}
            onClick={onConfirm}
          >
            {submitting ? "Working..." : content.confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}