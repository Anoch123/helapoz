
"use client";

import { Plus, Tags } from "lucide-react";

import { CategoryFilters } from "@/components/widgets/catalogue/categories/category-filters";
import { CategoryList } from "@/components/widgets/catalogue/categories/category-list";

import CategoryFormModal from "@/components/models/category-form-modal";
import CategoryStatusModal from "@/components/models/category-status-modal";

import { Button } from "@/components/ui/button";

import {
  PageContainer,
  PageHeader,
  Panel,
} from "@/components/widgets/layouts/page-kit";

import { useCatalogueCategories } from "@/hooks/use-catalogue-categories";
import { useCategoryFilters } from "@/hooks/use-category-filters";
import { useCategoryForm } from "@/hooks/use-category-form";
import { useCategoryStatus } from "@/hooks/use-category-status";

import { getSelectableParents } from "@/lib/utils/helper-functions";

import { Can } from "../../auth/access-control";

const CATEGORY_PERMISSIONS = {
  ADD: "products.categories.add",
  UPDATE: "products.categories.update",
  STATUS: "products.categories.update.status",
} as const;

export default function CategoryManagement() {
  const filters = useCategoryFilters();

  const {
    categories,
    total,
    loading,
    error,
    createCategory,
    updateCategory,
    updateCategoryStatus,
  } = useCatalogueCategories({
    search: filters.search,
    status: filters.status,
  });

  // Category details management
  const categoryForm = useCategoryForm({
    createCategory,
    updateCategory,
  });

  // Category status management
  const categoryStatus = useCategoryStatus({
    updateCategoryStatus,
  });

  const addButton = (
    <Can permissions={CATEGORY_PERMISSIONS.ADD}>
      <Button onClick={categoryForm.openCreate} className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700">
        <Plus className="mr-2 h-4 w-4" />
        Add Category
      </Button>
    </Can>
  );

  return (
    <PageContainer>
      <PageHeader
        icon={Tags}
        title="Category Management"
        description="Create, organize, and manage your catalogue categories."
        actions={addButton}
      />

      <Panel
        title="Category List"
        description={
          loading || error
            ? "Search and manage your categories."
            : `${total} ${total === 1 ? "category" : "categories"}`
        }
      >
        <CategoryFilters
          search={filters.search}
          status={filters.status}
          onSearchChange={filters.setSearch}
          onStatusChange={filters.setStatus}
        />

        <CategoryList
          categories={categories}
          loading={loading}
          error={error}
          isFiltered={filters.isFiltered}
          processingId={categoryStatus.processingId}
          onCreate={categoryForm.openCreate}
          onClearFilters={filters.clearFilters}
          onEdit={categoryForm.openEdit}
          onToggleStatus={categoryStatus.request}
        />
      </Panel>

      {/* Create / Edit Category */}
      <CategoryFormModal
        open={categoryForm.isOpen}
        isEditing={Boolean(categoryForm.editingCategory)}
        form={categoryForm.form}
        parentOptions={getSelectableParents(
          categories,
          categoryForm.editingCategory?.id
        )}
        nameError={categoryForm.nameError}
        isSubmitting={categoryForm.isSubmitting}
        onOpenChange={categoryForm.onOpenChange}
        onFieldChange={categoryForm.setField}
        onSubmit={categoryForm.submit}
        canAddPermission={CATEGORY_PERMISSIONS.ADD}
        canUpdatePermission={CATEGORY_PERMISSIONS.UPDATE}
      />

      {/* Archive / Reactivate Category */}
      <CategoryStatusModal
        open={categoryStatus.isOpen}
        isArchiving={categoryStatus.isArchiving}
        targetName={categoryStatus.target?.name}
        isSubmitting={Boolean(categoryStatus.processingId)}
        onOpenChange={categoryStatus.onOpenChange}
        onConfirm={categoryStatus.confirm}
        canUpdateStatusPermission={CATEGORY_PERMISSIONS.STATUS}
      />
    </PageContainer>
  );
}
