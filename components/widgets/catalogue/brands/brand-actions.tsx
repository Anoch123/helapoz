
import { Archive, Loader2, Pencil, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import type {
  CatalogueBrand,
  BrandRowHandlers,
} from "@/lib/types/helper.type";

type BrandActionsProps = BrandRowHandlers & {
  brand: CatalogueBrand;
};

export function BrandActions({
  brand,
  processingId,
  onEdit,
  onToggleStatus,
}: BrandActionsProps) {
  const isActive = brand.status === "ACTIVE";
  const isBusy = processingId === brand.id;

  return (
    <div className="flex justify-end gap-2">
      <Button
        variant="outline"
        size="icon"
        title="Edit brand"
        aria-label={`Edit ${brand.name}`}
        onClick={() => onEdit(brand)}
        disabled={isBusy}
      >
        <Pencil />
      </Button>

      <Button
        variant="outline"
        size="icon"
        title={isActive ? "Archive brand" : "Reactivate brand"}
        aria-label={`${isActive ? "Archive" : "Reactivate"} ${brand.name}`}
        onClick={() => onToggleStatus(brand)}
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
