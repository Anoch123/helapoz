import { Archive, Loader2, Pencil, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { CatalogueProducts } from "@/lib/types/helper.type";
import { Can } from "../../auth/access-control";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

type ProductsActionsProps = {
  products: CatalogueProducts;
  processingId: string | null;
  loadingProductId: string | null;
  onEdit: (product: CatalogueProducts) => void;
  onToggleStatus: (product: CatalogueProducts) => void;
};

export function ProductsActions({
  products,
  processingId,
  loadingProductId,
  onEdit,
  onToggleStatus,
}: ProductsActionsProps) {
  const isActive = products.status === "ACTIVE";
  const isBusy = processingId === products.id;
  const isLoadingProduct = loadingProductId === products.id;

  return (
    <div className="flex justify-end gap-2">
      <Can permissions={HELAPOZ_PERMISSIONS.PRODUCTS_UPDATE}>
        <Button
          type="button"
          variant="outline"
          size="icon"
          title={isLoadingProduct ? "Loading product..." : "Edit product"}
          aria-label={`Edit ${products.name}`}
          onClick={() => onEdit(products)}
          disabled={isBusy || isLoadingProduct || loadingProductId !== null}
        >
          {isLoadingProduct ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Pencil className="size-4" />
          )}
        </Button>
      </Can>

      <Can permissions={HELAPOZ_PERMISSIONS.PRODUCTS_STATUS_UPDATE}>
        <Button
          type="button"
          variant="outline"
          size="icon"
          title={isActive ? "Archive product" : "Reactivate product"}
          aria-label={`${isActive ? "Archive" : "Reactivate"} ${products.name}`}
          onClick={() => onToggleStatus(products)}
          disabled={isBusy || isLoadingProduct}
        >
          {isBusy ? (
            <Loader2 className="size-4 animate-spin" />
          ) : isActive ? (
            <Archive className="size-4" />
          ) : (
            <RotateCcw className="size-4" />
          )}
        </Button>
      </Can>
    </div>
  );
}
