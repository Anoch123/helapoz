import { Archive, Loader2, Pencil, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { CategoryRowHandlers } from "@/lib/types/helper.type";
import type { CatalogueCategory } from "@/lib/types/helper.type";

type CategoryActionsProps = CategoryRowHandlers & {
  category: CatalogueCategory;
};

export function CategoryActions({
  category,
  processingId,
  onEdit,
  onToggleStatus,
}: CategoryActionsProps) {
  const isActive = category.status === "ACTIVE";
  const isBusy = processingId === category.id;

  return (
    <div className="flex justify-end gap-2">
      <Button
        variant="outline"
        size="icon"
        title="Edit category"
        aria-label={`Edit ${category.name}`}
        onClick={() => onEdit(category)}
        disabled={isBusy}
      >
        <Pencil />
      </Button>

      <Button
        variant="outline"
        size="icon"
        title={isActive ? "Archive category" : "Reactivate category"}
        aria-label={`${isActive ? "Archive" : "Reactivate"} ${category.name}`}
        onClick={() => onToggleStatus(category)}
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