
import { useState } from "react";
import { toast } from "sonner";

import type {
  CatalogueBrand,
  UpdateCatalogueBrandStatusInput,
} from "@/lib/types/helper.type";

import { getErrorMessage } from "@/lib/utils/helper-functions";

interface BrandStatusMutations {
  updateBrandStatus: (
    id: string,
    input: UpdateCatalogueBrandStatusInput
  ) => Promise<CatalogueBrand>;
}

/** Confirmation state and logic for archiving / reactivating a brand. */
export function useBrandStatus({
  updateBrandStatus,
}: BrandStatusMutations) {
  const [isOpen, setIsOpen] = useState(false);

  const [target, setTarget] =
    useState<CatalogueBrand | null>(null);

  const [processingId, setProcessingId] =
    useState<string | null>(null);

  const isArchiving = target?.status === "ACTIVE";

  function request(brand: CatalogueBrand) {
    setTarget(brand);
    setIsOpen(true);
  }

  function onOpenChange(next: boolean) {
    if (!processingId) {
      setIsOpen(next);
    }
  }

  async function confirm() {
    if (!target || processingId) return;

    const brandId = target.id;
    const nextStatus = isArchiving ? "ARCHIVED" : "ACTIVE";

    setProcessingId(brandId);

    try {
      await updateBrandStatus(brandId, {
        status: nextStatus,
      });

      toast.success(
        isArchiving
          ? "Brand archived successfully."
          : "Brand reactivated successfully."
      );

      setIsOpen(false);
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Unable to update brand status.")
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
