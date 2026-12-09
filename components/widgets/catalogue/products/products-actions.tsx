
import { Archive, Loader2, Pencil, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { CatalogueProducts } from "@/lib/types/helper.type";

type ProductsActionsProps = {
  products: CatalogueProducts;
  processingId: string | null;
  onEdit: (product: CatalogueProducts) => void;
  onToggleStatus: (product: CatalogueProducts) => void;
};

export function ProductsActions({
  products,
  processingId,
  onEdit,
  onToggleStatus,
}: ProductsActionsProps) {
  const isActive = products.status === "ACTIVE";
  const isBusy = processingId === products.id;

  return (
    <div className="flex justify-end gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon"
        title="Edit product"
        aria-label={`Edit ${products.name}`}
        onClick={() => onEdit(products)}
        disabled={isBusy}
      >
        <Pencil />
      </Button>

      <Button
        type="button"
        variant="outline"
        size="icon"
        title={isActive ? "Archive product" : "Reactivate product"}
        aria-label={`${isActive ? "Archive" : "Reactivate"} ${products.name}`}
        onClick={() => onToggleStatus(products)}
        disabled={isBusy}
      >
        {isBusy ? (
          <Loader2 className="animate-spin" />
        ) : isActive ? (
          <Archive />
        ) : (
          <RotateCcw />
        )}
      </Button>
    </div>
  );
}
