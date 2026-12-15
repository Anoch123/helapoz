
"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export type ConfirmState =
  | { kind: "remove"; itemId: string; name: string }
  | { kind: "post" }
  | { kind: "cancel" }
  | null;

type Props = {
  confirm: ConfirmState;
  submitting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};

export default function AdjustmentConfirmDialog({
  confirm,
  submitting,
  onOpenChange,
  onConfirm,
}: Props) {
  const title =
    confirm?.kind === "remove"
      ? "Remove this item?"
      : confirm?.kind === "post"
        ? "Post this adjustment?"
        : "Cancel this draft?";

  const description =
    confirm?.kind === "remove"
      ? `"${confirm.name}" will be removed from the adjustment.`
      : confirm?.kind === "post"
        ? "Stock balances will be updated and this action cannot be undone."
        : "This draft adjustment will be cancelled. This action cannot be undone.";

  const actionLabel =
    confirm?.kind === "remove"
      ? "Remove item"
      : confirm?.kind === "post"
        ? "Post adjustment"
        : "Cancel adjustment";

  const cancelLabel =
    confirm?.kind === "cancel" ? "Keep draft" : "Go back";

  const isPost = confirm?.kind === "post";

  return (
    <AlertDialog
      open={confirm !== null}
      onOpenChange={(open) => {
        if (!submitting) onOpenChange(open);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>

          <AlertDialogDescription>
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={submitting}>
            {cancelLabel}
          </AlertDialogCancel>

          <AlertDialogAction
            onClick={(event) => {
              event.preventDefault();
              onConfirm();
            }}
            disabled={submitting}
            className={
              isPost
                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                : "bg-destructive text-destructive-foreground hover:bg-destructive/90"
            }
          >
            {submitting ? "Working..." : actionLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
