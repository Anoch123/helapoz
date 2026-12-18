
"use client";

import { Plus, Tags } from "lucide-react";

import { BrandFilters } from "@/components/widgets/catalogue/brands/brand-filters";
import { BrandList } from "@/components/widgets/catalogue/brands/brand-list";

import BrandFormModal from "@/components/models/brand-form-modal";

import { Button } from "@/components/ui/button";

import {
  PageContainer,
  PageHeader,
  Panel,
} from "@/components/widgets/layouts/page-kit";

import { useCatalogueBrands } from "@/hooks/use-catalogue-brands";
import { useBrandForm } from "@/hooks/use-brand-form";
import { useBrandStatus } from "@/hooks/use-brand-status";

import { Can } from "../../auth/access-control";
import { useCatalogueBrandFilters } from "@/hooks/use-catalogue-brand-filters";
import BrandStatusModal from "./brand-status-modal";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

export default function BrandManagement() {
  const filters = useCatalogueBrandFilters();

  const {
    brands,
    total,
    loading,
    error,
    createBrand,
    updateBrand,
    updateBrandStatus,
  } = useCatalogueBrands({
    search: filters.search,
    status: filters.status,
  });

  // Brand details management
  const brandForm = useBrandForm({
    createBrand,
    updateBrand,
  });

  // Brand status management
  const brandStatus = useBrandStatus({
    updateBrandStatus,
  });

  const addButton = (
    <Can permissions={HELAPOZ_PERMISSIONS.PRODUCTS_BRANDS_ADD}>
      <Button onClick={brandForm.openCreate} className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700">
        <Plus className="mr-2 h-4 w-4" />
        Add Brand
      </Button>
    </Can>
  );

  return (
    <PageContainer>
      <PageHeader
        icon={Tags}
        title="Brand Management"
        description="Create and manage your catalogue brands."
        actions={addButton}
      />

      <Panel
        title="Brand List"
        description={
          loading || error
            ? "Search and manage your brands."
            : `${total} ${total === 1 ? "brand" : "brands"}`
        }
      >
        <BrandFilters
          search={filters.search}
          status={filters.status}
          onSearchChange={filters.setSearch}
          onStatusChange={filters.setStatus}
        />

        <BrandList
          brands={brands}
          loading={loading}
          error={error}
          isFiltered={filters.isFiltered}
          processingId={brandStatus.processingId}
          onCreate={brandForm.openCreate}
          onClearFilters={filters.clearFilters}
          onEdit={brandForm.openEdit}
          onToggleStatus={brandStatus.request}
        />
      </Panel>

      {/* Create / Edit Brand */}
      <BrandFormModal
        open={brandForm.isOpen}
        isEditing={Boolean(brandForm.editingBrand)}
        form={brandForm.form}
        nameError={brandForm.nameError}
        isSubmitting={brandForm.isSubmitting}
        onOpenChange={brandForm.onOpenChange}
        onFieldChange={brandForm.setField}
        onSubmit={brandForm.submit}
        canAddPermission={HELAPOZ_PERMISSIONS.PRODUCTS_BRANDS_ADD}
        canUpdatePermission={HELAPOZ_PERMISSIONS.PRODUCTS_BRANDS_UPDATE}
      />

      {/* Archive / Reactivate Brand */}
      <BrandStatusModal
        open={brandStatus.isOpen}
        isArchiving={brandStatus.isArchiving}
        targetName={brandStatus.target?.name}
        isSubmitting={Boolean(brandStatus.processingId)}
        onOpenChange={brandStatus.onOpenChange}
        onConfirm={brandStatus.confirm}
        canUpdateStatusPermission={HELAPOZ_PERMISSIONS.PRODUCTS_BRANDS_UPDATE_STATUS}
      />
    </PageContainer>
  );
}
