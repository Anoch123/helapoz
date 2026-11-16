"use client";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import PasswordResetForm from "../form/staff/password-reset/password-reset-form";

type PasswordResetModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the validated new password. Return a truthy value on success. */
  onSubmit: (password: string) => Promise<unknown> | unknown;
  isSubmitting?: boolean;
  /** Shown in the description, e.g. "Set a new password for John." */
  targetName?: string;
  minLength?: number;
  title?: string;
  submitLabel?: string;
};

export default function PasswordResetModal({
  open,
  onOpenChange,
  onSubmit,
  isSubmitting,
  targetName,
  minLength,
  title,
  submitLabel,
}: PasswordResetModalProps) {
  const close = () => onOpenChange(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden rounded-2xl border-primary/10 p-0 shadow-2xl sm:max-w-md">
        {/* Content unmounts on close, so the form's state resets each time. */}
        <PasswordResetForm
          onSubmit={onSubmit}
          onCancel={close}
          onSuccess={close}
          isSubmitting={isSubmitting}
          targetName={targetName}
          minLength={minLength}
          title={title}
          submitLabel={submitLabel}
        />
      </DialogContent>
    </Dialog>
  );
}