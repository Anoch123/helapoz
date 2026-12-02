
import { BrandActions } from "@/components/widgets/catalogue/brands/brand-actions";
import { StatusBadge } from "@/components/widgets/layouts/page-kit";

import type { BrandViewProps } from "@/lib/types/helper.type";

/** Phone layout. */
export function BrandCardList({
  brands,
  ...handlers
}: BrandViewProps) {
  return (
    <ul className="divide-y md:hidden">
      {brands.map((brand) => (
        <li key={brand.id} className="space-y-3 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="break-words text-sm font-medium">
                {brand.name}
              </p>

              {brand.description && (
                <p className="mt-1 line-clamp-2 break-words text-xs text-muted-foreground">
                  {brand.description}
                </p>
              )}
            </div>

            <StatusBadge status={brand.status} />
          </div>

          <div className="flex items-center justify-end gap-3">
            <BrandActions brand={brand} {...handlers} />
          </div>
        </li>
      ))}
    </ul>
  );
}
