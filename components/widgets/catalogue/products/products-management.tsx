"use client";

import { Package, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Can } from "@/components/widgets/auth/access-control";

import ProductStatusModal from "@/components/models/product-status-modal";
import CatalogueProductsFormModal from "@/components/models/catalogue-products-form-modal";

import { useProducts } from "@/hooks/use-products";
import { useCatalogueCategories } from "@/hooks/use-catalogue-categories";
import { useCatalogueBrands } from "@/hooks/use-catalogue-brands";
import { useProductForm } from "@/hooks/use-product-form";
import { useProductStatus } from "@/hooks/use-product-status";
import { useMeasurementUnits } from "@/hooks/use-measurement-units";

import { ProductsFilters } from "./products-filters";
import { ProductsList } from "./products-list";

import { PageContainer, PageHeader, Panel } from "../../layouts/page-kit";

import { useCatalogueProductsFilters } from "@/hooks/use-catalogue-products-filters";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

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
    getProductById,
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

  const {
    units: measurementUnits,
    loading: measurementUnitsLoading,
    error: measurementUnitsError,
  } = useMeasurementUnits();

  const productForm = useProductForm({
    createProduct,
    updateProduct,
    getProductById,
    measurementUnits,
  });

  const productStatus = useProductStatus({
    updateProductStatus,
  });

  const addButton = (
    <Can permissions={HELAPOZ_PERMISSIONS.PRODUCTS_CREATE}>
      <Button
        onClick={productForm.openCreate}
        disabled={measurementUnitsLoading}
        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700"
      >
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
        description="Manage products, pricing, variations and measurement units."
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
          loadingProductId={productForm.loadingProductId}
          onCreate={productForm.openCreate}
          onClearFilters={filters.clearFilters}
          onEdit={productForm.openEdit}
          onToggleStatus={productStatus.request}
        />

        {measurementUnitsError && (
          <p className="mt-2 text-sm text-destructive">
            Unable to load measurement units: {measurementUnitsError}
          </p>
        )}

        <CatalogueProductsFormModal
          open={productForm.isOpen}
          isEditing={Boolean(productForm.editingProduct)}
          form={productForm.form}
          errors={productForm.errors}
          isSubmitting={productForm.isSubmitting}
          categories={categories}
          brands={brands}
          measurementUnits={measurementUnits}
          measurementUnitsLoading={measurementUnitsLoading}
          variants={productForm.variants}
          onVariantsChange={productForm.setVariants}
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
