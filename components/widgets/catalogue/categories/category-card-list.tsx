import { CategoryActions } from "@/components/widgets/catalogue/categories/category-actions";
import { StatusBadge } from "@/components/widgets/layouts/page-kit";
import type { CategoryViewProps } from "@/lib/types/helper.type";

/** Phone layout. */
export function CategoryCardList({
  categories,
  getParentLabel,
  ...handlers
}: CategoryViewProps) {
  return (
    <ul className="divide-y md:hidden">
      {categories.map((category) => (
        <li key={category.id} className="space-y-3 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="break-words text-sm font-medium">{category.name}</p>
              {category.description && (
                <p className="mt-1 line-clamp-2 break-words text-xs text-muted-foreground">
                  {category.description}
                </p>
              )}
            </div>
            <StatusBadge status={category.status} />
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-xs text-muted-foreground">
              {getParentLabel(category)}
            </p>
            <CategoryActions category={category} {...handlers} />
          </div>
        </li>
      ))}
    </ul>
  );
}