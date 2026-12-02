import type { FormEvent } from "react";
import { ChevronRight, FolderTree, Loader2 } from "lucide-react";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { InlineAlert } from "@/components/widgets/layouts/page-kit";
import {
  CATEGORY_DESCRIPTION_MAX_LENGTH,
  CATEGORY_NAME_MAX_LENGTH,
  NO_PARENT_VALUE,
} from "@/lib/constants/helper-constants";
import type { CategoryForm } from "@/lib/types/helper.type";
import type { CatalogueCategory } from "@/lib/types/helper.type";
import { Can } from "../widgets/auth/access-control";

type CategoryFormModalProps = {
  open: boolean;
  isEditing: boolean;
  form: CategoryForm;
  parentOptions: CatalogueCategory[];
  nameError: string | null;
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onFieldChange: <K extends keyof CategoryForm>(
    field: K,
    value: CategoryForm[K],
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
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </label>
      {counter && (
        <span className="text-xs tabular-nums text-muted-foreground">
          {counter}
        </span>
      )}
    </div>
  );
}

export default function CategoryFormModal({
  open,
  isEditing,
  form,
  parentOptions,
  nameError,
  isSubmitting,
  onOpenChange,
  onFieldChange,
  onSubmit,
  canAddPermission,
  canUpdatePermission,
}: CategoryFormModalProps) {
  const selectedParent = parentOptions.find(
    (category) => category.id === form.parent_id,
  );
  const trimmedName = form.name.trim();

  const submitButton = (label: string) => (
    <Button type="submit" disabled={isSubmitting} className="min-w-36">
      {isSubmitting && <Loader2 className="animate-spin" />}
      {label}
    </Button>
  );

  const selectedLabel = form.parent_id
    ? (selectedParent?.name ?? "Select parent category")
    : "No parent (Root category)";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[520px]">
        <form onSubmit={onSubmit} noValidate>
          {/* Header band */}
          <DialogHeader className="flex-row items-center gap-4 space-y-0 border-b bg-muted/40 px-6 py-5 text-left">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
              <FolderTree className="size-5" />
            </div>
            <div className="space-y-1">
              <DialogTitle className="text-lg leading-none">
                {isEditing ? "Edit Category" : "Create Category"}
              </DialogTitle>
              <DialogDescription>
                {isEditing
                  ? "Update the details or move it under another parent."
                  : "Name it, then optionally nest it under a parent."}
              </DialogDescription>
            </div>
          </DialogHeader>

          {/* Body */}
          <div className="space-y-5 px-6 py-6">
            <div className="space-y-2">
              <FieldHeader
                htmlFor="category-name"
                label="Category Name"
                required
                counter={`${form.name.length}/${CATEGORY_NAME_MAX_LENGTH}`}
              />
              <Input
                id="category-name"
                placeholder="e.g. Beverages"
                value={form.name}
                onChange={(event) => onFieldChange("name", event.target.value)}
                maxLength={CATEGORY_NAME_MAX_LENGTH}
                required
                autoFocus
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? "category-name-error" : undefined}
              />
              {nameError && (
                <div id="category-name-error">
                  <InlineAlert>{nameError}</InlineAlert>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <FieldHeader htmlFor="category-parent" label="Parent Category" />
              <Select
                value={form.parent_id ?? NO_PARENT_VALUE}
                onValueChange={(value) =>
                  onFieldChange(
                    "parent_id",
                    value === NO_PARENT_VALUE ? null : value,
                  )
                }
              >
                <SelectTrigger
                  id="category-parent"
                  aria-label="Parent Category"
                  className="w-full"
                >
                  <SelectValue placeholder="Select parent category">
                    {selectedLabel}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_PARENT_VALUE}>
                    No parent (Root category)
                  </SelectItem>
                  {parentOptions.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Live hierarchy preview */}
              <div className="flex items-center gap-1.5 rounded-lg border border-dashed bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                <span className="font-medium">Root</span>
                {selectedParent && (
                  <>
                    <ChevronRight className="size-3 shrink-0" />
                    <span className="truncate font-medium">
                      {selectedParent.name}
                    </span>
                  </>
                )}
                <ChevronRight className="size-3 shrink-0" />
                <span
                  className={
                    trimmedName
                      ? "truncate font-semibold text-foreground"
                      : "italic"
                  }
                >
                  {trimmedName || "New category"}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <FieldHeader
                htmlFor="category-description"
                label="Description"
                counter={`${form.description.length}/${CATEGORY_DESCRIPTION_MAX_LENGTH}`}
              />
              <Textarea
                id="category-description"
                placeholder="What belongs in this category? (optional)"
                value={form.description}
                onChange={(event) =>
                  onFieldChange("description", event.target.value)
                }
                maxLength={CATEGORY_DESCRIPTION_MAX_LENGTH}
                rows={4}
                className="resize-none"
              />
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
                {submitButton("Create Category")}
              </Can>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
