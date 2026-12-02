import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { EMPTY_CATEGORY_FORM } from "@/lib/constants/helper-constants";
import type { CategoryForm, CategoryFormMutations } from "@/lib/types/helper.type";
import type { CatalogueCategory } from "@/lib/types/helper.type";
import {
  getErrorMessage,
  toCategoryForm,
  toCategoryPayload,
} from "@/lib/utils/helper-functions";

import { createCatalogueCategorySchema } from "@/lib/validations/catalogue-category.schema";

/** State and submit logic for the create / edit modal. */
export function useCategoryForm({
  createCategory,
  updateCategory,
}: CategoryFormMutations) {
  const [isOpen, setIsOpen] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<CatalogueCategory | null>(null);
  const [form, setForm] = useState<CategoryForm>(EMPTY_CATEGORY_FORM);
  const [nameError, setNameError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function open(category: CatalogueCategory | null) {
    setEditingCategory(category);
    setForm(category ? toCategoryForm(category) : EMPTY_CATEGORY_FORM);
    setNameError(null);
    setIsOpen(true);
  }

  function onOpenChange(next: boolean) {
    if (!isSubmitting) setIsOpen(next);
  }

  function setField<K extends keyof CategoryForm>(
    field: K,
    value: CategoryForm[K],
  ) {
    if (field === "name") setNameError(null);
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validation = createCatalogueCategorySchema.safeParse(form);

    if (!validation.success) {
      const nameIssue = validation.error.issues.find(
        (issue) => issue.path[0] === "name",
      );

      if (nameIssue) {
        setNameError(nameIssue.message);
      } else {
        toast.error(
          validation.error.issues[0]?.message ?? "Invalid category data.",
        );
      }

      return;
    }

    setNameError(null);

    setIsSubmitting(true);

    try {
      const payload = toCategoryPayload(form);

      if (editingCategory) {
        await updateCategory(editingCategory.id, payload);
        toast.success("Category updated successfully.");
      } else {
        await createCategory(payload);
        toast.success("Category created successfully.");
      }

      setIsOpen(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to save category."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return {
    isOpen,
    editingCategory,
    form,
    nameError,
    isSubmitting,
    openCreate: () => open(null),
    openEdit: (category: CatalogueCategory) => open(category),
    onOpenChange,
    setField,
    submit,
  };
}
