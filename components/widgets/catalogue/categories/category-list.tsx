import { useMemo } from "react";
import { AlertTriangle, FolderTree, Plus } from "lucide-react";

import { CategoryCardList } from "@/components/widgets/catalogue/categories/category-card-list";
import { CategoryTable } from "@/components/widgets/catalogue/categories/category-table";
import { Button } from "@/components/ui/button";
import {
  EmptyState,
  LoadingState,
} from "@/components/widgets/layouts/page-kit";
import type { CategoryRowHandlers } from "@/lib/types/helper.type";
import type { CatalogueCategory } from "@/lib/types/helper.type";
import { createParentLabelResolver } from "@/lib/utils/helper-functions";
import { TableSkeleton } from "../../layouts/table-skeleton";

type CategoryListProps = CategoryRowHandlers & {
  categories: CatalogueCategory[];
  loading: boolean;
  error?: string | null;
  isFiltered: boolean;
  onCreate: () => void;
  onClearFilters: () => void;
};

/** Picks what to show: loading, error, empty or the categories. */
export function CategoryList({
  categories,
  loading,
  error,
  isFiltered,
  onCreate,
  onClearFilters,
  ...handlers
}: CategoryListProps) {
  const getParentLabel = useMemo(
    () => createParentLabelResolver(categories),
    [categories]
  );

  if (loading) {
    return <TableSkeleton />;
  }

  if (error) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Couldn't load categories"
        description={error}
        action={
          <Button variant="outline" onClick={() => window.location.reload()}>
            Retry
          </Button>
        }
      />
    );
  }

  if (categories.length === 0) {
    return (
      <EmptyState
        icon={FolderTree}
        title="No categories found"
        description={
          isFiltered
            ? "Nothing matches your search or filter."
            : "Create your first category to organize your catalogue."
        }
        action={
          isFiltered ? (
            <Button variant="outline" onClick={onClearFilters}>
              Clear Filters
            </Button>
          ) : (
            <Button onClick={onCreate}>
              <Plus />
              Create Category
            </Button>
          )
        }
      />
    );
  }

  const viewProps = { categories, getParentLabel, ...handlers };

  return (
    <>
      <CategoryTable {...viewProps} />
      <CategoryCardList {...viewProps} />
    </>
  );
}