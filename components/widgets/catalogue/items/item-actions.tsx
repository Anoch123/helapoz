
import { Archive, Loader2, Pencil, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { CatalogueItem } from "@/lib/types/helper.type";

type ItemActionsProps = {
  item: CatalogueItem;
  processingId: string | null;
  onEdit: (product: CatalogueItem) => void;
  onToggleStatus: (product: CatalogueItem) => void;
};

export function ItemActions({
  item,
  processingId,
  onEdit,
  onToggleStatus,
}: ItemActionsProps) {
  const isActive = item.status === "ACTIVE";
  const isBusy = processingId === item.id;

  return (
    <div className="flex justify-end gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon"
        title="Edit product"
        aria-label={`Edit ${item.name}`}
        onClick={() => onEdit(item)}
        disabled={isBusy}
      >
        <Pencil />
      </Button>

      <Button
        type="button"
        variant="outline"
        size="icon"
        title={isActive ? "Archive product" : "Reactivate product"}
        aria-label={`${isActive ? "Archive" : "Reactivate"} ${item.name}`}
        onClick={() => onToggleStatus(item)}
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
