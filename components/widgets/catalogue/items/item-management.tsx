
"use client";

import type { ElementType } from "react";
import {
  Package,
  Plus,
  Archive,
  CheckCircle2,
} from "lucide-react";

import type { CatalogueItem } from "@/lib/types/helper.type";

import { Button } from "@/components/ui/button";
import { Can } from "@/components/widgets/auth/access-control";

import ProductStatusModal from "@/components/models/product-status-modal";
import CatalogueItemFormModal from "@/components/models/catalogue-item-form-modal";

import { useProducts } from "@/hooks/use-products";
import { useCatalogueItemFilters } from "@/hooks/use-catalogue-item-filters";
import { useCatalogueCategories } from "@/hooks/use-catalogue-categories";
import { useCatalogueBrands } from "@/hooks/use-catalogue-brands";
import { useProductForm } from "@/hooks/use-product-form";
import { useProductStatus } from "@/hooks/use-product-status";

import { ItemFilters } from "./item-filters";
import { ItemList } from "./item-list";

function ProductSummary({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string;
  value: number;
  description: string;
  icon: ElementType;
}) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">
          {title}
        </p>

        <div className="rounded-lg bg-primary/10 p-2 text-primary">
          <Icon className="size-4" />
        </div>
      </div>

      <p className="mt-3 text-2xl font-semibold tracking-tight">
        {value}
      </p>

      <p className="mt-1 text-xs text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

export function ItemManagement() {
  const filters = useCatalogueItemFilters();

  const {
    products,
    total,
    loading,
    error,
    createProduct,
    updateProduct,
    updateProductStatus,
  } = useProducts({
    search: filters.search,
    status: filters.status,
  });

  const { categories } = useCatalogueCategories({
    status: "ACTIVE",
  });

  const { brands } = useCatalogueBrands({
    status: "ACTIVE",
  });

  const productForm = useProductForm({
    createProduct,
    updateProduct,
  });

  const productStatus = useProductStatus({
    updateProductStatus,
  });

  const activeProducts = products.filter(
    (product: CatalogueItem) => product.status === "ACTIVE",
  ).length;

  const archivedProducts = products.filter(
    (product: CatalogueItem) => product.status === "ARCHIVED",
  ).length;

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Package className="size-5 text-primary" />

            <h1 className="text-2xl font-semibold tracking-tight">
              Products
            </h1>
          </div>

          <p className="text-sm text-muted-foreground">
            Manage your products, pricing, product details and images.
          </p>
        </div>

        <Can permissions="products.create">
          <Button onClick={productForm.openCreate}>
            <Plus className="mr-2 size-4" />
            Add Product
          </Button>
        </Can>
      </div>

      {/* Product summaries */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <ProductSummary
          title="Total Products"
          value={total}
          description="Products matching your filters"
          icon={Package}
        />

        <ProductSummary
          title="Active Products"
          value={activeProducts}
          description="Active products in loaded results"
          icon={CheckCircle2}
        />

        <ProductSummary
          title="Archived Products"
          value={archivedProducts}
          description="Archived products in loaded results"
          icon={Archive}
        />
      </div>

      {/* Product filters */}
      <div className="space-y-3">
        <div>
          <h2 className="text-base font-semibold">
            Product List
          </h2>

          <p className="text-sm text-muted-foreground">
            Search and manage your products.
          </p>
        </div>

        <ItemFilters
          search={filters.search}
          status={filters.status}
          onSearchChange={filters.setSearch}
          onStatusChange={filters.setStatus}
        />
      </div>

      {/* Product listing */}
      <ItemList
        items={products}
        loading={loading}
        error={error}
        isFiltered={filters.isFiltered}
        processingId={productStatus.processingId}
        onCreate={productForm.openCreate}
        onClearFilters={filters.clearFilters}
        onEdit={productForm.openEdit}
        onToggleStatus={productStatus.request}
      />

      {/* Product create / edit form */}
      <CatalogueItemFormModal
        open={productForm.isOpen}
        isEditing={Boolean(productForm.editingProduct)}
        form={productForm.form}
        nameError={productForm.nameError}
        isSubmitting={productForm.isSubmitting}
        categories={categories}
        brands={brands}
        onOpenChange={productForm.onOpenChange}
        onFieldChange={productForm.setField}
        onSubmit={productForm.submit}
      />

      {/* Product archive / reactivate confirmation */}
      <ProductStatusModal
        open={productStatus.isOpen}
        isArchiving={productStatus.isArchiving ?? false}
        targetName={productStatus.target?.name}
        isSubmitting={Boolean(productStatus.processingId)}
        onOpenChange={productStatus.onOpenChange}
        onConfirm={productStatus.confirm}
        canUpdateStatusPermission="products.update"
      />
    </div>
  );
}
