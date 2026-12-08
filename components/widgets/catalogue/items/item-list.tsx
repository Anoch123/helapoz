
"use client";

import { AlertTriangle, Package, Plus } from "lucide-react";

import { ItemTable } from "@/components/widgets/catalogue/items/item-table";
import { ItemCardList } from "@/components/widgets/catalogue/items/item-card-list";

import { Button } from "@/components/ui/button";

import {
  EmptyState,
  LoadingState,
} from "@/components/widgets/layouts/page-kit";

import type { CatalogueItem } from "@/lib/types/helper.type";

type ItemListProps = {
  items: CatalogueItem[];
  loading: boolean;
  error?: string | null;
  isFiltered: boolean;
  processingId: string | null;
  onCreate: () => void;
  onClearFilters: () => void;
  onEdit: (product: CatalogueItem) => void;
  onToggleStatus: (product: CatalogueItem) => void;
};

export function ItemList({
  items,
  loading,
  error,
  isFiltered,
  processingId,
  onCreate,
  onClearFilters,
  onEdit,
  onToggleStatus,
}: ItemListProps) {
  if (loading) {
    return <LoadingState label="Loading products..." />;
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

  if (items.length === 0) {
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
    items,
    processingId,
    onEdit,
    onToggleStatus,
  };

  return (
    <div className="space-y-4">
      <ItemTable {...viewProps} />
      <ItemCardList {...viewProps} />
    </div>
  );
}
