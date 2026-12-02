
import { useState } from "react";
import { toast } from "sonner";

import type {
  CatalogueCategory,
  CategoryStatusMutations,
} from "@/lib/types/helper.type";

import { getErrorMessage } from "@/lib/utils/helper-functions";

/** Confirmation state and logic for archiving / reactivating a category. */
export function useCategoryStatus({
  updateCategoryStatus,
}: CategoryStatusMutations) {
  const [isOpen, setIsOpen] = useState(false);

  const [target, setTarget] =
    useState<CatalogueCategory | null>(null);

  const [processingId, setProcessingId] =
    useState<string | null>(null);

  const isArchiving = target?.status === "ACTIVE";

  function request(category: CatalogueCategory) {
    setTarget(category);
    setIsOpen(true);
  }

  function onOpenChange(next: boolean) {
    if (!processingId) {
      setIsOpen(next);
    }
  }

  async function confirm() {
    if (!target || processingId) return;

    const categoryId = target.id;
    const nextStatus = isArchiving ? "ARCHIVED" : "ACTIVE";

    setProcessingId(categoryId);

    try {
      await updateCategoryStatus(categoryId, {
        status: nextStatus,
      });

      toast.success(
        isArchiving
          ? "Category archived successfully."
          : "Category reactivated successfully."
      );

      setIsOpen(false);
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Unable to update category status.")
      );
    } finally {
      setProcessingId(null);
    }
  }

  return {
    isOpen,
    target,
    isArchiving,
    processingId,
    request,
    onOpenChange,
    confirm,
  };
}
