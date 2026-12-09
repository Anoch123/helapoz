"use client";

import type { FormEvent } from "react";
import { Package, Tags, DollarSign, Settings2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type ProductFormValues = {
  name: string;
  description: string;
  category_id: string;
  brand_id: string;
  product_code: string;
  sku: string;
  barcode: string;
  manufacturer: string;
  model: string;
  purchase_price: string;
  selling_price: string;
  wholesale_price: string;
  discount_type: string;
  discount_value: string;
  tax_rate: string;
  tax_inclusive: boolean;
  specifications: string;
  weight: string;
  length: string;
  width: string;
  height: string;
  warranty_period: string;
  expiry_date: string;
  notes: string;
};

type CatalogueOption = {
  id: string;
  name: string;
};

type CatalogueProductsFormModalProps = {
  open: boolean;
  isEditing: boolean;
  form: ProductFormValues;
  errors: Partial<Record<keyof ProductFormValues, string>>;
  isSubmitting: boolean;
  categories: CatalogueOption[];
  brands: CatalogueOption[];
  onOpenChange: (open: boolean) => void;
  onFieldChange: <K extends keyof ProductFormValues>(
    field: K,
    value: ProductFormValues[K],
  ) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

function SectionHeading({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-4" />
      </div>

      <div className="space-y-0.5">
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

function Field({
  label,
  id,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
  disabled = false,
  min,
  step,
  error,
}: {
  label: string;
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  disabled?: boolean;
  min?: string;
  step?: string;
  error?: string;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {required && <span className="text-destructive"> *</span>}
      </label>

      <Input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        min={min}
        step={step}
        aria-invalid={Boolean(error)}
        className={
          error ? "border-destructive focus-visible:ring-destructive" : ""
        }
      />

      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

export default function CatalogueProductsFormModal({
  open,
  isEditing,
  form,
  errors,
  isSubmitting,
  categories,
  brands,
  onOpenChange,
  onFieldChange,
  onSubmit,
}: CatalogueProductsFormModalProps) {
  const disabled = isSubmitting;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] gap-0 overflow-hidden p-0 sm:max-w-[850px]">
        <DialogHeader className="border-b bg-muted/30 px-6 py-5 text-left">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Package className="size-5" />
            </div>

            <div className="space-y-1">
              <DialogTitle className="text-lg">
                {isEditing ? "Edit Product" : "Add New Product"}
              </DialogTitle>

              <DialogDescription>
                Enter product information, pricing and additional details.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-col">
          <div className="max-h-[calc(92vh-155px)] space-y-8 overflow-y-auto px-6 py-6">
            {/* Basic information */}
            <section className="space-y-4">
              <SectionHeading
                icon={Package}
                title="Basic Information"
                description="Enter the main information about your product."
              />

              <Field
                id="product-name"
                label="Product Name"
                value={form.name}
                onChange={(value) => onFieldChange("name", value)}
                placeholder="e.g. Samsung Galaxy S25"
                required
                disabled={disabled}
                error={errors.name}
              />

              <div className="space-y-2">
                <label
                  htmlFor="product-description"
                  className="text-sm font-medium"
                >
                  Description
                </label>

                <Textarea
                  id="product-description"
                  value={form.description}
                  onChange={(event) =>
                    onFieldChange("description", event.target.value)
                  }
                  placeholder="Describe this product..."
                  rows={4}
                  maxLength={5000}
                  disabled={disabled}
                  aria-invalid={Boolean(errors.description)}
                  className={
                    errors.description
                      ? "border-destructive focus-visible:ring-destructive"
                      : ""
                  }
                />
                {errors.description && (
                  <p className="text-xs text-destructive">
                    {errors.description}
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  id="product-code"
                  label="Product Code"
                  value={form.product_code}
                  onChange={(value) => onFieldChange("product_code", value)}
                  placeholder="e.g. PRD-0001"
                  disabled={disabled}
                  error={errors.product_code}
                />

                <Field
                  id="product-sku"
                  label="SKU"
                  value={form.sku}
                  onChange={(value) => onFieldChange("sku", value)}
                  placeholder="e.g. SAM-S25"
                  disabled={disabled}
                  error={errors.sku}
                />

                <Field
                  id="product-barcode"
                  label="Barcode"
                  value={form.barcode}
                  onChange={(value) => onFieldChange("barcode", value)}
                  placeholder="Enter barcode"
                  disabled={disabled}
                  error={errors.barcode}
                />

                <Field
                  id="product-manufacturer"
                  label="Manufacturer"
                  value={form.manufacturer}
                  onChange={(value) => onFieldChange("manufacturer", value)}
                  placeholder="Manufacturer name"
                  disabled={disabled}
                  error={errors.manufacturer}
                />

                <Field
                  id="product-model"
                  label="Model"
                  value={form.model}
                  onChange={(value) => onFieldChange("model", value)}
                  placeholder="Model number or name"
                  disabled={disabled}
                  error={errors.model}
                />
              </div>
            </section>

            {/* Classification */}
            <section className="space-y-4 border-t pt-6">
              <SectionHeading
                icon={Tags}
                title="Category & Brand"
                description="Organise products using your existing categories and brands."
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label
                    htmlFor="product-category"
                    className="text-sm font-medium"
                  >
                    Category
                  </label>

                  <select
                    id="product-category"
                    value={form.category_id}
                    onChange={(event) =>
                      onFieldChange("category_id", event.target.value)
                    }
                    disabled={disabled}
                    aria-invalid={Boolean(errors.category_id)}
                    className={`flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm ${
                      errors.category_id ? "border-destructive" : "border-input"
                    }`}
                  >
                    <option value="">No category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                  {errors.category_id && (
                    <p className="text-xs text-destructive">
                      {errors.category_id}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="product-brand"
                    className="text-sm font-medium"
                  >
                    Brand
                  </label>

                  <select
                    id="product-brand"
                    value={form.brand_id}
                    onChange={(event) =>
                      onFieldChange("brand_id", event.target.value)
                    }
                    disabled={disabled}
                    aria-invalid={Boolean(errors.brand_id)}
                    className={`flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm ${
                      errors.brand_id ? "border-destructive" : "border-input"
                    }`}
                  >
                    <option value="">No brand</option>
                    {brands.map((brand) => (
                      <option key={brand.id} value={brand.id}>
                        {brand.name}
                      </option>
                    ))}
                  </select>
                  {errors.brand_id && (
                    <p className="text-xs text-destructive">
                      {errors.brand_id}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Pricing */}
            <section className="space-y-4 border-t pt-6">
              <SectionHeading
                icon={DollarSign}
                title="Pricing & Tax"
                description="Set purchase, selling and wholesale prices."
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  id="purchase-price"
                  label="Purchase Price"
                  type="number"
                  value={form.purchase_price}
                  onChange={(value) => onFieldChange("purchase_price", value)}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  disabled={disabled}
                  error={errors.purchase_price}
                />

                <Field
                  id="selling-price"
                  label="Selling Price"
                  type="number"
                  value={form.selling_price}
                  onChange={(value) => onFieldChange("selling_price", value)}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  disabled={disabled}
                  error={errors.selling_price}
                />

                <Field
                  id="wholesale-price"
                  label="Wholesale Price"
                  type="number"
                  value={form.wholesale_price}
                  onChange={(value) => onFieldChange("wholesale_price", value)}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  disabled={disabled}
                  error={errors.wholesale_price}
                />

                <div className="space-y-2">
                  <label
                    htmlFor="discount-type"
                    className="text-sm font-medium"
                  >
                    Discount Type
                  </label>

                  <select
                    id="discount-type"
                    value={form.discount_type}
                    onChange={(event) =>
                      onFieldChange("discount_type", event.target.value)
                    }
                    disabled={disabled}
                    aria-invalid={Boolean(errors.discount_type)}
                    className={`flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm ${
                      errors.discount_type
                        ? "border-destructive"
                        : "border-input"
                    }`}
                  >
                    <option value="">No discount</option>
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED">Fixed amount</option>
                  </select>
                  {errors.discount_type && (
                    <p className="text-xs text-destructive">
                      {errors.discount_type}
                    </p>
                  )}
                </div>

                <Field
                  id="discount-value"
                  label="Discount Value"
                  type="number"
                  value={form.discount_value}
                  onChange={(value) => onFieldChange("discount_value", value)}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  disabled={disabled || !form.discount_type}
                  error={errors.discount_value}
                />

                <Field
                  id="tax-rate"
                  label="Tax Rate (%)"
                  type="number"
                  value={form.tax_rate}
                  onChange={(value) => onFieldChange("tax_rate", value)}
                  placeholder="0"
                  min="0"
                  step="0.01"
                  disabled={disabled}
                  error={errors.tax_rate}
                />
              </div>

              <label className="flex items-start gap-3 rounded-lg border p-3">
                <input
                  type="checkbox"
                  checked={form.tax_inclusive}
                  onChange={(event) =>
                    onFieldChange("tax_inclusive", event.target.checked)
                  }
                  disabled={disabled}
                  className="mt-1"
                />

                <span>
                  <span className="block text-sm font-medium">
                    Tax inclusive pricing
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    The selling price already includes the applicable tax.
                  </span>
                </span>
              </label>
            </section>

            {/* Additional details */}
            <section className="space-y-4 border-t pt-6">
              <SectionHeading
                icon={Settings2}
                title="Additional Details"
                description="Optional technical and product information."
              />

              <Field
                id="product-weight"
                label="Weight"
                type="number"
                value={form.weight}
                onChange={(value) => onFieldChange("weight", value)}
                placeholder="0.00"
                min="0"
                step="0.001"
                disabled={disabled}
                error={errors.weight}
              />

              <div className="space-y-2">
                <p className="text-sm font-medium">Dimensions</p>

                <div className="grid gap-3 sm:grid-cols-3">
                  <Field
                    id="product-length"
                    label="Length"
                    type="number"
                    value={form.length}
                    onChange={(value) => onFieldChange("length", value)}
                    min="0"
                    step="0.01"
                    disabled={disabled}
                    error={errors.length}
                  />

                  <Field
                    id="product-width"
                    label="Width"
                    type="number"
                    value={form.width}
                    onChange={(value) => onFieldChange("width", value)}
                    min="0"
                    step="0.01"
                    disabled={disabled}
                    error={errors.width}
                  />

                  <Field
                    id="product-height"
                    label="Height"
                    type="number"
                    value={form.height}
                    onChange={(value) => onFieldChange("height", value)}
                    min="0"
                    step="0.01"
                    disabled={disabled}
                    error={errors.height}
                  />
                </div>

                <p className="text-xs text-muted-foreground">
                  Enter dimensions using one consistent measurement unit for
                  your products.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  id="warranty-period"
                  label="Warranty Period (Months)"
                  type="number"
                  value={form.warranty_period}
                  onChange={(value) => onFieldChange("warranty_period", value)}
                  min="0"
                  step="1"
                  disabled={disabled}
                  error={errors.warranty_period}
                />

                <Field
                  id="expiry-date"
                  label="Expiry Date"
                  type="date"
                  value={form.expiry_date}
                  onChange={(value) => onFieldChange("expiry_date", value)}
                  disabled={disabled}
                  error={errors.expiry_date}
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="product-specifications"
                  className="text-sm font-medium"
                >
                  Specifications
                </label>

                <Textarea
                  id="product-specifications"
                  value={form.specifications}
                  onChange={(event) =>
                    onFieldChange("specifications", event.target.value)
                  }
                  placeholder={
                    'Enter JSON, e.g. {"color":"Black","memory":"256GB"}'
                  }
                  rows={4}
                  disabled={disabled}
                  aria-invalid={Boolean(errors.specifications)}
                  className={
                    errors.specifications
                      ? "border-destructive focus-visible:ring-destructive"
                      : ""
                  }
                />

                {errors.specifications ? (
                  <p className="text-xs text-destructive">
                    {errors.specifications}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Enter specifications as JSON key-value pairs.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label htmlFor="product-notes" className="text-sm font-medium">
                  Internal Notes
                </label>

                <Textarea
                  id="product-notes"
                  value={form.notes}
                  onChange={(event) =>
                    onFieldChange("notes", event.target.value)
                  }
                  placeholder="Additional information for your staff..."
                  rows={3}
                  disabled={disabled}
                  aria-invalid={Boolean(errors.notes)}
                  className={
                    errors.notes
                      ? "border-destructive focus-visible:ring-destructive"
                      : ""
                  }
                />
                {errors.notes && (
                  <p className="text-xs text-destructive">{errors.notes}</p>
                )}
              </div>
            </section>
          </div>

          <DialogFooter className="border-t bg-muted/30 px-6 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={disabled}
            >
              Cancel
            </Button>

            <Button type="submit" disabled={disabled}>
              {isSubmitting
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Create Product"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
