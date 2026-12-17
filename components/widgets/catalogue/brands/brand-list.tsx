
import { AlertTriangle, Tags, Plus } from "lucide-react";

import { BrandTable } from "@/components/widgets/catalogue/brands/brand-table";
import { BrandCardList } from "@/components/widgets/catalogue/brands/brand-card-list";

import { Button } from "@/components/ui/button";

import {
  EmptyState,
  LoadingState,
} from "@/components/widgets/layouts/page-kit";

import type {
  BrandRowHandlers,
  CatalogueBrand,
} from "@/lib/types/helper.type";
import { TableSkeleton } from "../../layouts/table-skeleton";

type BrandListProps = BrandRowHandlers & {
  brands: CatalogueBrand[];
  loading: boolean;
  error?: string | null;
  isFiltered: boolean;
  onCreate: () => void;
  onClearFilters: () => void;
};

/** Picks what to show: loading, error, empty or the brands. */
export function BrandList({
  brands,
  loading,
  error,
  isFiltered,
  onCreate,
  onClearFilters,
  ...handlers
}: BrandListProps) {
  if (loading) {
    return <TableSkeleton />;
  }

  if (error) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Couldn't load brands"
        description={error}
        action={
          <Button
            variant="outline"
            onClick={() => window.location.reload()}
          >
            Retry
          </Button>
        }
      />
    );
  }

  if (brands.length === 0) {
    return (
      <EmptyState
        icon={Tags}
        title="No brands found"
        description={
          isFiltered
            ? "Nothing matches your search or filter."
            : "Create your first brand to organize your catalogue items."
        }
        action={
          isFiltered ? (
            <Button variant="outline" onClick={onClearFilters}>
              Clear Filters
            </Button>
          ) : (
            <Button onClick={onCreate}>
              <Plus />
              Create Brand
            </Button>
          )
        }
      />
    );
  }

  const viewProps = { brands, ...handlers };

  return (
    <>
      <BrandTable {...viewProps} />
      <BrandCardList {...viewProps} />
    </>
  );
}
