"use client";

import type { FormEvent, ComponentType } from "react";
import {
  Package,
  Tags,
  DollarSign,
  Settings2,
  Plus,
  Trash2,
  Layers,
  Ruler,
} from "lucide-react";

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
import type { CatalogueMeasurementUnit } from "@/lib/types/helper.type";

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

type ProductVariantAttribute = {
  attribute_name: string;
  attribute_value: string;
};

type ProductVariantUnit = {
  unit_id: string;
  conversion_factor: number;
  is_sellable: boolean;
  is_purchasable: boolean;
};

export type ProductVariantFormValue = {
  id?: string;
  variant_name: string;
  sku: string | null;
  barcode: string | null;
  cost_price: number | null;
  unit_id: string;
  attributes: ProductVariantAttribute[];
  additional_units: ProductVariantUnit[];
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

  measurementUnits: CatalogueMeasurementUnit[];
  measurementUnitsLoading: boolean;

  variants: ProductVariantFormValue[];
  onVariantsChange: (variants: ProductVariantFormValue[]) => void;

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
  icon: ComponentType<{ className?: string }>;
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

function SelectField({
  label,
  value,
  onChange,
  options,
  disabled,
  placeholder = "Select an option",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
  placeholder?: string;
}) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">{label}</label>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function createEmptyVariant(
  units: CatalogueMeasurementUnit[],
  index: number,
): ProductVariantFormValue {
  return {
    variant_name: index === 0 ? "Default" : `Variant ${index + 1}`,
    sku: null,
    barcode: null,
    cost_price: null,
    unit_id: units[0]?.id ?? "",
    attributes: [],
    additional_units: [],
  };
}

export default function CatalogueProductsFormModal({
  open,
  isEditing,
  form,
  errors,
  isSubmitting,
  categories,
  brands,
  measurementUnits,
  measurementUnitsLoading,
  variants,
  onVariantsChange,
  onOpenChange,
  onFieldChange,
  onSubmit,
}: CatalogueProductsFormModalProps) {
  const disabled = isSubmitting;

  const safeMeasurementUnits = measurementUnits ?? [];
  const safeVariants = variants ?? [];

  function updateVariant(
    index: number,
    changes: Partial<ProductVariantFormValue>,
  ) {
    onVariantsChange(
      variants.map((variant, variantIndex) =>
        variantIndex === index ? { ...variant, ...changes } : variant,
      ),
    );
  }

  function addVariant() {
    onVariantsChange([
      ...variants,
      createEmptyVariant(measurementUnits, variants.length),
    ]);
  }

  function removeVariant(index: number) {
    if (variants.length <= 1) return;

    onVariantsChange(variants.filter((_, i) => i !== index));
  }

  function addAttribute(variantIndex: number) {
    const variant = variants[variantIndex];

    updateVariant(variantIndex, {
      attributes: [
        ...variant.attributes,
        { attribute_name: "", attribute_value: "" },
      ],
    });
  }

  function updateAttribute(
    variantIndex: number,
    attributeIndex: number,
    field: keyof ProductVariantAttribute,
    value: string,
  ) {
    const attributes = variants[variantIndex].attributes.map(
      (attribute, index) =>
        index === attributeIndex ? { ...attribute, [field]: value } : attribute,
    );

    updateVariant(variantIndex, { attributes });
  }

  function removeAttribute(variantIndex: number, attributeIndex: number) {
    updateVariant(variantIndex, {
      attributes: variants[variantIndex].attributes.filter(
        (_, index) => index !== attributeIndex,
      ),
    });
  }

  function addAdditionalUnit(variantIndex: number) {
    const variant = variants[variantIndex];

    const availableUnit = measurementUnits.find(
      (unit) =>
        unit.id !== variant.unit_id &&
        !variant.additional_units.some(
          (additional) => additional.unit_id === unit.id,
        ),
    );

    if (!availableUnit) return;

    updateVariant(variantIndex, {
      additional_units: [
        ...variant.additional_units,
        {
          unit_id: availableUnit.id,
          conversion_factor: 1,
          is_sellable: true,
          is_purchasable: true,
        },
      ],
    });
  }

  function updateAdditionalUnit(
    variantIndex: number,
    unitIndex: number,
    changes: Partial<ProductVariantUnit>,
  ) {
    const additional_units = variants[variantIndex].additional_units.map(
      (unit, index) => (index === unitIndex ? { ...unit, ...changes } : unit),
    );

    updateVariant(variantIndex, { additional_units });
  }

  function removeAdditionalUnit(variantIndex: number, unitIndex: number) {
    updateVariant(variantIndex, {
      additional_units: variants[variantIndex].additional_units.filter(
        (_, index) => index !== unitIndex,
      ),
    });
  }

  function getUnitLabel(unitId: string) {
    const unit = measurementUnits.find((item) => item.id === unitId);
    return unit ? `${unit.name} (${unit.symbol})` : "Unknown unit";
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] gap-0 overflow-hidden p-0 sm:max-w-[900px]">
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
                Manage product information, variations, units and pricing.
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

              <p className="text-xs text-muted-foreground">
                At least one of Product Code or SKU is required. You can also
                enter identifiers separately for each variation below.
              </p>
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
                    Category <span className="text-destructive">*</span>
                  </label>
                  <select
                    id="product-category"
                    value={form.category_id}
                    onChange={(event) =>
                      onFieldChange("category_id", event.target.value)
                    }
                    disabled={disabled}
                    aria-invalid={Boolean(errors.category_id)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="">Select category</option>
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
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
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

            {/* Product variations and units */}
            <section className="space-y-5 border-t pt-6">
              <SectionHeading
                icon={Layers}
                title="Variations & Units"
                description="Configure stock-tracked variants and their selling or purchasing units."
              />

              {measurementUnitsLoading ? (
                <p className="rounded-lg border p-4 text-sm text-muted-foreground">
                  Loading measurement units...
                </p>
              ) : (measurementUnits ?? []).length === 0 ? (
                <p className="rounded-lg border border-destructive/40 p-4 text-sm text-destructive">
                  No active measurement units are available. Please check your
                  measurement units configuration.
                </p>
              ) : null}

              {variants.map((variant, variantIndex) => (
                <div
                  key={variant.id ?? variantIndex}
                  className="space-y-5 rounded-xl border p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-semibold">
                        {variantIndex === 0
                          ? "Default Variation"
                          : `Variation ${variantIndex + 1}`}
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        {variantIndex === 0
                          ? "The primary stock-tracked variant."
                          : "A separate stock-tracked variant."}
                      </p>
                    </div>

                    {variants.length > 1 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        disabled={disabled}
                        onClick={() => removeVariant(variantIndex)}
                      >
                        <Trash2 className="mr-2 size-4" />
                        Remove
                      </Button>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      id={`variant-name-${variantIndex}`}
                      label="Variation Name"
                      value={variant.variant_name}
                      onChange={(value) =>
                        updateVariant(variantIndex, { variant_name: value })
                      }
                      placeholder="e.g. Default, Red - Large"
                      required
                      disabled={disabled}
                    />

                    <Field
                      id={`variant-cost-${variantIndex}`}
                      label="Variant Cost Price"
                      value={
                        variant.cost_price == null
                          ? ""
                          : String(variant.cost_price)
                      }
                      onChange={(value) =>
                        updateVariant(variantIndex, {
                          cost_price: value === "" ? null : Number(value),
                        })
                      }
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      disabled={disabled}
                    />

                    <Field
                      id={`variant-sku-${variantIndex}`}
                      label="Variant SKU"
                      value={variant.sku ?? ""}
                      onChange={(value) =>
                        updateVariant(variantIndex, { sku: value || null })
                      }
                      placeholder="Optional variant SKU"
                      disabled={disabled}
                    />

                    <Field
                      id={`variant-barcode-${variantIndex}`}
                      label="Variant Barcode"
                      value={variant.barcode ?? ""}
                      onChange={(value) =>
                        updateVariant(variantIndex, { barcode: value || null })
                      }
                      placeholder="Optional variant barcode"
                      disabled={disabled}
                    />
                  </div>

                  <div className="space-y-2">
                    <SelectField
                      label="Base Unit"
                      value={variant.unit_id}
                      onChange={(value) =>
                        updateVariant(variantIndex, {
                          unit_id: value,
                          additional_units: variant.additional_units.filter(
                            (unit) => unit.unit_id !== value,
                          ),
                        })
                      }
                      disabled={disabled || measurementUnitsLoading}
                      options={measurementUnits.map((unit) => ({
                        value: unit.id,
                        label: `${unit.name} (${unit.symbol}) - ${unit.dimension}`,
                      }))}
                      placeholder="Select base unit"
                    />
                    <p className="text-xs text-muted-foreground">
                      Stock quantities are stored using this base unit.
                    </p>
                  </div>

                  {/* Additional units */}
                  <div className="space-y-3 rounded-lg bg-muted/30 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h5 className="text-sm font-medium">
                          Additional Units
                        </h5>
                        <p className="text-xs text-muted-foreground">
                          Add alternative selling or purchasing units.
                        </p>
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={
                          disabled ||
                          measurementUnitsLoading ||
                          measurementUnits.length <=
                            variant.additional_units.length + 1
                        }
                        onClick={() => addAdditionalUnit(variantIndex)}
                      >
                        <Plus className="mr-1 size-4" />
                        Add Unit
                      </Button>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      Base unit: 1 {getUnitLabel(variant.unit_id)}
                    </p>

                    {variant.additional_units.map((unit, unitIndex) => {
                      const selectableUnits = measurementUnits.filter(
                        (measurementUnit) =>
                          measurementUnit.id === unit.unit_id ||
                          (measurementUnit.id !== variant.unit_id &&
                            !variant.additional_units.some(
                              (other, otherIndex) =>
                                otherIndex !== unitIndex &&
                                other.unit_id === measurementUnit.id,
                            )),
                      );

                      return (
                        <div
                          key={`${variantIndex}-unit-${unitIndex}`}
                          className="space-y-3 rounded-lg border bg-background p-3"
                        >
                          <div className="grid gap-3 sm:grid-cols-[1fr_130px_auto]">
                            <SelectField
                              label="Unit"
                              value={unit.unit_id}
                              onChange={(value) =>
                                updateAdditionalUnit(variantIndex, unitIndex, {
                                  unit_id: value,
                                })
                              }
                              disabled={disabled}
                              options={selectableUnits.map((item) => ({
                                value: item.id,
                                label: `${item.name} (${item.symbol})`,
                              }))}
                            />

                            <div className="space-y-2">
                              <label className="text-sm font-medium">
                                Conversion
                              </label>
                              <Input
                                type="number"
                                min="0.000001"
                                step="0.000001"
                                value={unit.conversion_factor}
                                onChange={(event) =>
                                  updateAdditionalUnit(
                                    variantIndex,
                                    unitIndex,
                                    {
                                      conversion_factor: Number(
                                        event.target.value,
                                      ),
                                    },
                                  )
                                }
                                disabled={disabled}
                              />
                            </div>

                            <div className="flex items-end">
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="text-destructive"
                                disabled={disabled}
                                onClick={() =>
                                  removeAdditionalUnit(variantIndex, unitIndex)
                                }
                                aria-label="Remove additional unit"
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            </div>
                          </div>

                          <p className="text-xs text-muted-foreground">
                            1 {getUnitLabel(unit.unit_id)} ={" "}
                            {unit.conversion_factor || 0}{" "}
                            {getUnitLabel(variant.unit_id)}
                          </p>

                          <div className="flex flex-wrap gap-5">
                            <label className="flex items-center gap-2 text-sm">
                              <input
                                type="checkbox"
                                checked={unit.is_sellable}
                                onChange={(event) =>
                                  updateAdditionalUnit(
                                    variantIndex,
                                    unitIndex,
                                    { is_sellable: event.target.checked },
                                  )
                                }
                                disabled={disabled}
                              />
                              Available for selling
                            </label>

                            <label className="flex items-center gap-2 text-sm">
                              <input
                                type="checkbox"
                                checked={unit.is_purchasable}
                                onChange={(event) =>
                                  updateAdditionalUnit(
                                    variantIndex,
                                    unitIndex,
                                    { is_purchasable: event.target.checked },
                                  )
                                }
                                disabled={disabled}
                              />
                              Available for purchasing
                            </label>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Variant attributes */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h5 className="text-sm font-medium">
                          Variation Attributes
                        </h5>
                        <p className="text-xs text-muted-foreground">
                          Describe options such as size, colour or material.
                        </p>
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={disabled}
                        onClick={() => addAttribute(variantIndex)}
                      >
                        <Plus className="mr-1 size-4" />
                        Add Attribute
                      </Button>
                    </div>

                    {variant.attributes.map((attribute, attributeIndex) => (
                      <div
                        key={`${variantIndex}-attribute-${attributeIndex}`}
                        className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
                      >
                        <Input
                          value={attribute.attribute_name}
                          onChange={(event) =>
                            updateAttribute(
                              variantIndex,
                              attributeIndex,
                              "attribute_name",
                              event.target.value,
                            )
                          }
                          placeholder="e.g. Size"
                          disabled={disabled}
                          aria-label="Attribute name"
                        />

                        <Input
                          value={attribute.attribute_value}
                          onChange={(event) =>
                            updateAttribute(
                              variantIndex,
                              attributeIndex,
                              "attribute_value",
                              event.target.value,
                            )
                          }
                          placeholder="e.g. Large"
                          disabled={disabled}
                          aria-label="Attribute value"
                        />

                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="text-destructive"
                          disabled={disabled}
                          onClick={() =>
                            removeAttribute(variantIndex, attributeIndex)
                          }
                          aria-label="Remove attribute"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={
                  disabled ||
                  measurementUnitsLoading ||
                  (measurementUnits ?? []).length === 0
                }
                onClick={addVariant}
              >
                <Plus className="mr-2 size-4" />
                Add Product Variation
              </Button>
            </section>

            {/* Pricing */}
            <section className="space-y-4 border-t pt-6">
              <SectionHeading
                icon={DollarSign}
                title="Pricing & Tax"
                description="Set product-level purchase, selling and wholesale prices."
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
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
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
                  Enter dimensions using one consistent measurement unit.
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
            <Button
              type="submit"
              disabled={
                disabled ||
                measurementUnitsLoading ||
                (measurementUnits ?? []).length === 0
              }
            >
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
