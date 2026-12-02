
import type { FormEvent } from "react";
import { Tag, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { InlineAlert } from "@/components/widgets/layouts/page-kit";

import {
  CATEGORY_DESCRIPTION_MAX_LENGTH,
  CATEGORY_NAME_MAX_LENGTH,
} from "@/lib/constants/helper-constants";

import type { BrandForm } from "@/lib/types/helper.type";

import { Can } from "../widgets/auth/access-control";

type BrandFormModalProps = {
  open: boolean;
  isEditing: boolean;
  form: BrandForm;
  nameError: string | null;
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onFieldChange: <K extends keyof BrandForm>(
    field: K,
    value: BrandForm[K]
  ) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  canAddPermission: string;
  canUpdatePermission: string;
};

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
      <label htmlFor={htmlFor} className="text-sm font-medium leading-none">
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

export default function BrandFormModal({
  open,
  isEditing,
  form,
  nameError,
  isSubmitting,
  onOpenChange,
  onFieldChange,
  onSubmit,
  canAddPermission,
  canUpdatePermission,
}: BrandFormModalProps) {
  const trimmedName = form.name.trim();

  const submitButton = (label: string) => (
    <Button type="submit" disabled={isSubmitting} className="min-w-36">
      {isSubmitting && <Loader2 className="animate-spin" />}
      {label}
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[520px]">
        <form onSubmit={onSubmit} noValidate>
          {/* Header */}
          <DialogHeader className="flex-row items-center gap-4 space-y-0 border-b bg-muted/40 px-6 py-5 text-left">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
              <Tag className="size-5" />
            </div>

            <div className="space-y-1">
              <DialogTitle className="text-lg leading-none">
                {isEditing ? "Edit Brand" : "Create Brand"}
              </DialogTitle>

              <DialogDescription>
                {isEditing
                  ? "Update the brand details."
                  : "Add a brand to organize your catalogue items."}
              </DialogDescription>
            </div>
          </DialogHeader>

          {/* Body */}
          <div className="space-y-5 px-6 py-6">
            <div className="space-y-2">
              <FieldHeader
                htmlFor="brand-name"
                label="Brand Name"
                required
                counter={`${form.name.length}/${CATEGORY_NAME_MAX_LENGTH}`}
              />

              <Input
                id="brand-name"
                placeholder="e.g. Samsung"
                value={form.name}
                onChange={(event) =>
                  onFieldChange("name", event.target.value)
                }
                maxLength={CATEGORY_NAME_MAX_LENGTH}
                required
                autoFocus
                aria-invalid={Boolean(nameError)}
                aria-describedby={
                  nameError ? "brand-name-error" : undefined
                }
              />

              {nameError && (
                <div id="brand-name-error">
                  <InlineAlert>{nameError}</InlineAlert>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <FieldHeader
                htmlFor="brand-description"
                label="Description"
                counter={`${form.description.length}/${CATEGORY_DESCRIPTION_MAX_LENGTH}`}
              />

              <Textarea
                id="brand-description"
                placeholder="Add a short description about this brand (optional)"
                value={form.description}
                onChange={(event) =>
                  onFieldChange("description", event.target.value)
                }
                maxLength={CATEGORY_DESCRIPTION_MAX_LENGTH}
                rows={4}
                className="resize-none"
              />
            </div>

            {/* Live preview */}
            <div className="rounded-lg border border-dashed bg-muted/30 px-3 py-3">
              <p className="text-xs text-muted-foreground">
                Brand preview
              </p>

              <p className="mt-1 break-words text-sm font-semibold">
                {trimmedName || "New brand"}
              </p>

              {form.description.trim() && (
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                  {form.description.trim()}
                </p>
              )}
            </div>
          </div>

          {/* Footer */}
          <DialogFooter className="border-t bg-muted/40 px-6 py-4 sm:items-center sm:justify-end">
            <Button
              type="button"
              variant="ghost"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>

            {isEditing ? (
              <Can permissions={[canUpdatePermission]}>
                {submitButton("Save Changes")}
              </Can>
            ) : (
              <Can permissions={[canAddPermission]}>
                {submitButton("Create Brand")}
              </Can>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
