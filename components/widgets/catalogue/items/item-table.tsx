
import { Package } from "lucide-react";

import { ItemActions } from "@/components/widgets/catalogue/items/item-actions";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { StatusBadge } from "@/components/widgets/layouts/page-kit";

import type { CatalogueItem } from "@/lib/types/helper.type";

type ItemTableProps = {
  items: CatalogueItem[];
  processingId: string | null;
  onEdit: (item: CatalogueItem) => void;
  onToggleStatus: (item: CatalogueItem) => void;
};

function formatPrice(value: number | null | undefined) {
  if (value === null || value === undefined) {
    return "—";
  }

  return `LKR ${Number(value).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function ItemTable({
  items,
  ...handlers
}: ItemTableProps) {
  return (
    <div className="hidden md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Product</TableHead>
            <TableHead>Product Code / SKU</TableHead>
            <TableHead>Purchase Price</TableHead>
            <TableHead>Selling Price</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="pr-4 text-right">
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {items.map((product) => (
            <TableRow key={product.id}>
              <TableCell className="pl-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
                    <Package className="size-5 text-muted-foreground" />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {product.name}
                    </p>

                    {product.description && (
                      <p className="mt-1 max-w-xs truncate text-xs text-muted-foreground">
                        {product.description}
                      </p>
                    )}
                  </div>
                </div>
              </TableCell>

              <TableCell>
                <div className="space-y-1">
                  <p className="text-sm">
                    {product.product_code || "—"}
                  </p>

                  {product.sku && (
                    <p className="text-xs text-muted-foreground">
                      SKU: {product.sku}
                    </p>
                  )}
                </div>
              </TableCell>

              <TableCell>
                {formatPrice(product.purchase_price)}
              </TableCell>

              <TableCell>
                {formatPrice(product.selling_price)}
              </TableCell>

              <TableCell>
                <StatusBadge status={product.status} />
              </TableCell>

              <TableCell className="pr-4 text-right">
                <ItemActions item={product} {...handlers} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
