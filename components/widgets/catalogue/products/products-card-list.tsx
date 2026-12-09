
import { Package } from "lucide-react";

import { ProductsActions } from "@/components/widgets/catalogue/products/products-actions";
import { StatusBadge } from "@/components/widgets/layouts/page-kit";

import type { CatalogueProducts } from "@/lib/types/helper.type";

type ItemCardListProps = {
  products: CatalogueProducts[];
  processingId: string | null;
  loadingProductId: string | null;
  onEdit: (item: CatalogueProducts) => void;
  onToggleStatus: (item: CatalogueProducts) => void;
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

export function ProductsCardList({
  products,
  ...handlers
}: ItemCardListProps) {
  return (
    <ul className="divide-y md:hidden">
      {products.map((product) => (
        <li key={product.id} className="space-y-3 p-4">
          <div className="flex items-start gap-3">
            <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
              <Package className="size-6 text-muted-foreground" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="break-words text-sm font-medium">
                  {product.name}
                </p>

                <StatusBadge status={product.status} />
              </div>

              {product.description && (
                <p className="mt-1 line-clamp-2 break-words text-xs text-muted-foreground">
                  {product.description}
                </p>
              )}

              <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                {product.product_code && (
                  <p>Code: {product.product_code}</p>
                )}

                {product.sku && <p>SKU: {product.sku}</p>}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-md bg-muted/40 p-3">
            <div>
              <p className="text-xs text-muted-foreground">
                Purchase Price
              </p>
              <p className="mt-1 text-sm font-medium">
                {formatPrice(product.purchase_price)}
              </p>
            </div>

            <div>
              <p className="text-xs text-muted-foreground">
                Selling Price
              </p>
              <p className="mt-1 text-sm font-medium">
                {formatPrice(product.selling_price)}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <ProductsActions
              products={product}
              {...handlers}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
