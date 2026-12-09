"use client";

import { Package, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Can } from "@/components/widgets/auth/access-control";

import ProductStatusModal from "@/components/models/product-status-modal";

import { useProducts } from "@/hooks/use-products";
import { useCatalogueCategories } from "@/hooks/use-catalogue-categories";
import { useCatalogueBrands } from "@/hooks/use-catalogue-brands";
import { useProductForm } from "@/hooks/use-product-form";
import { useProductStatus } from "@/hooks/use-product-status";

import { ProductsFilters } from "./products-filters";
import { ProductsList } from "./products-list";
import { PageContainer, PageHeader, Panel } from "../../layouts/page-kit";
import { useCatalogueProductsFilters } from "@/hooks/use-catalogue-products-filters";
import CatalogueProductsFormModal from "@/components/models/catalogue-products-form-modal";

export function ProductsManagement() {
  const filters = useCatalogueProductsFilters();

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

  const addButton = (
    <Can permissions="products.create">
      <Button onClick={productForm.openCreate}>
        <Plus className="mr-2 size-4" />
        Add Product
      </Button>
    </Can>
  );

  return (
    <PageContainer>
      <PageHeader
        icon={Package}
        title="Products Management"
        description="Manage your products, pricing, product details and images."
        actions={addButton}
      />

      <Panel
        title="Products List"
        description={
          loading || error
            ? "Search and manage your products."
            : `${total} ${total === 1 ? "product" : "products"}`
        }
      >
        <ProductsFilters
          search={filters.search}
          status={filters.status}
          onSearchChange={filters.setSearch}
          onStatusChange={filters.setStatus}
        />

        <ProductsList
          products={products}
          loading={loading}
          error={error}
          isFiltered={filters.isFiltered}
          processingId={productStatus.processingId}
          onCreate={productForm.openCreate}
          onClearFilters={filters.clearFilters}
          onEdit={productForm.openEdit}
          onToggleStatus={productStatus.request}
        />

        <CatalogueProductsFormModal
          open={productForm.isOpen}
          isEditing={Boolean(productForm.editingProduct)}
          form={productForm.form}
          errors={productForm.errors}
          isSubmitting={productForm.isSubmitting}
          categories={categories}
          brands={brands}
          onOpenChange={productForm.onOpenChange}
          onFieldChange={productForm.setField}
          onSubmit={productForm.submit}
        />

        <ProductStatusModal
          open={productStatus.isOpen}
          isArchiving={productStatus.isArchiving ?? false}
          targetName={productStatus.target?.name}
          isSubmitting={Boolean(productStatus.processingId)}
          onOpenChange={productStatus.onOpenChange}
          onConfirm={productStatus.confirm}
          canUpdateStatusPermission="products.update"
        />
      </Panel>
    </PageContainer>
  );
}
