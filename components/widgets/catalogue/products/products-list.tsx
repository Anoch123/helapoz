
"use client";

import { AlertTriangle, Package, Plus } from "lucide-react";

import { ProductsTable } from "@/components/widgets/catalogue/products/products-table";
import { ProductsCardList } from "@/components/widgets/catalogue/products/products-card-list";

import { Button } from "@/components/ui/button";

import {
  EmptyState,
  LoadingState,
} from "@/components/widgets/layouts/page-kit";

import type { CatalogueProducts } from "@/lib/types/helper.type";
import { TableSkeleton } from "../../layouts/table-skeleton";

type ProductsListProps = {
  products: CatalogueProducts[];
  loading: boolean;
  error?: string | null;
  isFiltered: boolean;
  processingId: string | null;
  loadingProductId: string | null;
  onCreate: () => void;
  onClearFilters: () => void;
  onEdit: (product: CatalogueProducts) => void;
  onToggleStatus: (product: CatalogueProducts) => void;
};

export function ProductsList({
  products,
  loading,
  error,
  isFiltered,
  processingId,
  loadingProductId,
  onCreate,
  onClearFilters,
  onEdit,
  onToggleStatus,
}: ProductsListProps) {
  if (loading) {
    return <TableSkeleton />;
  }

  if (error) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Couldn't load products"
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

  if (products.length === 0) {
    return (
      <EmptyState
        icon={Package}
        title="No products found"
        description={
          isFiltered
            ? "No products match your search or filters."
            : "Create your first product to get started."
        }
        action={
          isFiltered ? (
            <Button variant="outline" onClick={onClearFilters}>
              Clear Filters
            </Button>
          ) : (
            <Button onClick={onCreate}>
              <Plus className="mr-2 size-4" />
              Create Product
            </Button>
          )
        }
      />
    );
  }

  const viewProps = {
    products,
    processingId,
    loadingProductId,
    onEdit,
    onToggleStatus,
  };

  return (
    <div className="space-y-4">
      <ProductsTable {...viewProps} />
      <ProductsCardList {...viewProps} />
    </div>
  );
}
