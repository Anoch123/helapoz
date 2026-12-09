
import { useState } from "react";
import { toast } from "sonner";

import type {
  CatalogueProducts,
  UpdateCatalogueProductsStatusInput,
} from "@/lib/types/helper.type";

import { getErrorMessage } from "@/lib/utils/helper-functions";

interface ProductStatusMutations {
  updateProductStatus: (
    id: string,
    input: UpdateCatalogueProductsStatusInput,
  ) => Promise<CatalogueProducts>;
}

export function useProductStatus({
  updateProductStatus,
}: ProductStatusMutations) {
  const [isOpen, setIsOpen] = useState(false);

  const [target, setTarget] =
    useState<CatalogueProducts | null>(null);

  const [processingId, setProcessingId] =
    useState<string | null>(null);

  const isArchiving = target?.status === "ACTIVE";

  function request(product: CatalogueProducts) {
    setTarget(product);
    setIsOpen(true);
  }

  function onOpenChange(next: boolean) {
    if (!processingId) {
      setIsOpen(next);
    }
  }

  async function confirm() {
    if (!target || processingId) return;

    const productId = target.id;
    const nextStatus = isArchiving ? "ARCHIVED" : "ACTIVE";

    setProcessingId(productId);

    try {
      await updateProductStatus(productId, {
        status: nextStatus,
      });

      toast.success(
        isArchiving
          ? "Product archived successfully."
          : "Product reactivated successfully.",
      );

      setIsOpen(false);
      setTarget(null);
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          "Unable to update product status.",
        ),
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
