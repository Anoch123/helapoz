
"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { toast } from "sonner";

import type {
  CatalogueProducts,
  CatalogueMeasurementUnit,
  CatalogueProductVariantInput,
  CreateCatalogueProductsInput,
  UpdateCatalogueProductsInput,
} from "@/lib/types/helper.type";

import type {
  ProductVariantFormValue,
} from "@/components/models/catalogue-products-form-modal";

import {
  createCatalogueProductsSchema,
  updateCatalogueProductsSchema,
} from "@/lib/validations/catalogue-products.schema";

import { getErrorMessage } from "@/lib/utils/helper-functions";

type ProductForm = {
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

type ProductFormErrors = Partial<Record<keyof ProductForm, string>>;

interface ProductFormMutations {
  createProduct: (
    input: CreateCatalogueProductsInput,
  ) => Promise<CatalogueProducts>;

  updateProduct: (
    id: string,
    input: UpdateCatalogueProductsInput,
  ) => Promise<CatalogueProducts>;

  getProductById: (id: string) => Promise<CatalogueProducts>;

  measurementUnits: CatalogueMeasurementUnit[];
}

const INITIAL_FORM: ProductForm = {
  name: "",
  description: "",
  category_id: "",
  brand_id: "",
  product_code: "",
  sku: "",
  barcode: "",
  manufacturer: "",
  model: "",
  purchase_price: "",
  selling_price: "",
  wholesale_price: "",
  discount_type: "",
  discount_value: "",
  tax_rate: "",
  tax_inclusive: false,
  specifications: "{}",
  weight: "",
  length: "",
  width: "",
  height: "",
  warranty_period: "",
  expiry_date: "",
  notes: "",
};

function nullableNumber(value: string): number | null {
  if (!value.trim()) return null;
  return Number(value);
}

function getDefaultUnitId(
  units: CatalogueMeasurementUnit[],
): string {
  return (
    units.find((unit) => unit.code === "UNIT")?.id ??
    units.find((unit) => unit.code === "PCS")?.id ??
    units[0]?.id ??
    ""
  );
}

function createInitialVariants(
  units: CatalogueMeasurementUnit[],
): ProductVariantFormValue[] {
  const unitId = getDefaultUnitId(units);

  if (!unitId) return [];

  return [
    {
      variant_name: "Default",
      sku: null,
      barcode: null,
      cost_price: null,
      unit_id: unitId,
      attributes: [],
      additional_units: [],
    },
  ];
}

function mapProductVariants(
  product: CatalogueProducts,
): ProductVariantFormValue[] {
  const activeVariants = (product.variants ?? []).filter(
    (variant) => variant.status === "ACTIVE",
  );

  return activeVariants.map((variant) => {
    const baseUnit = variant.units?.find(
      (unit) => unit.is_base,
    );

    return {
      id: variant.id,
      variant_name: variant.variant_name,
      sku: variant.sku,
      barcode: variant.barcode,
      cost_price: variant.cost_price,
      unit_id: baseUnit?.unit_id ?? variant.unit_id,
      attributes: (variant.attributes ?? []).map((attribute) => ({
        attribute_name: attribute.attribute_name,
        attribute_value: attribute.attribute_value,
      })),
      additional_units: (variant.units ?? [])
        .filter((unit) => !unit.is_base)
        .map((unit) => ({
          unit_id: unit.unit_id,
          conversion_factor: Number(unit.conversion_factor),
          is_sellable: unit.is_sellable,
          is_purchasable: unit.is_purchasable,
        })),
    };
  });
}

function parseSpecifications(
  value: string,
): Record<string, string> {
  if (!value.trim()) return {};

  const parsed: unknown = JSON.parse(value);

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    Array.isArray(parsed)
  ) {
    throw new Error("Specifications must be a JSON object.");
  }

  const result: Record<string, string> = {};

  for (const [key, item] of Object.entries(parsed)) {
    if (typeof item !== "string") {
      throw new Error(
        `Specification "${key}" must have a text value.`,
      );
    }

    const trimmedKey = key.trim();

    if (!trimmedKey) {
      throw new Error("Specification names cannot be empty.");
    }

    result[trimmedKey] = item.trim();
  }

  return result;
}

function getProductPayload(form: ProductForm) {
  const dimensions: Record<string, number> = {};

  for (const field of ["length", "width", "height"] as const) {
    const value = nullableNumber(form[field]);

    if (value !== null) {
      dimensions[field] = value;
    }
  }

  return {
    name: form.name.trim(),
    description: form.description.trim() || null,
    category_id: form.category_id || null,
    brand_id: form.brand_id || null,
    product_code: form.product_code.trim() || null,
    sku: form.sku.trim() || null,
    barcode: form.barcode.trim() || null,
    manufacturer: form.manufacturer.trim() || null,
    model: form.model.trim() || null,
    purchase_price: nullableNumber(form.purchase_price),
    selling_price: nullableNumber(form.selling_price),
    wholesale_price: nullableNumber(form.wholesale_price),
    discount_type: form.discount_type || null,
    discount_value: nullableNumber(form.discount_value),
    tax_rate: nullableNumber(form.tax_rate),
    tax_inclusive: form.tax_inclusive,
    specifications: parseSpecifications(form.specifications),
    weight: nullableNumber(form.weight),
    dimensions,
    warranty_period: form.warranty_period.trim()
      ? Number(form.warranty_period)
      : null,
    expiry_date: form.expiry_date || null,
    notes: form.notes.trim() || null,
  };
}

function getVariantPayload(
  variants: ProductVariantFormValue[],
): CatalogueProductVariantInput[] {
  return variants.map((variant) => ({
    ...(variant.id ? { id: variant.id } : {}),
    variant_name: variant.variant_name.trim(),
    sku: variant.sku?.trim() || null,
    barcode: variant.barcode?.trim() || null,
    cost_price: variant.cost_price,
    unit_id: variant.unit_id,
    attributes: variant.attributes.map((attribute) => ({
      attribute_name: attribute.attribute_name.trim(),
      attribute_value: attribute.attribute_value.trim(),
    })),
    additional_units: variant.additional_units.map((unit) => ({
      unit_id: unit.unit_id,
      conversion_factor: Number(unit.conversion_factor),
      is_sellable: unit.is_sellable,
      is_purchasable: unit.is_purchasable,
    })),
  }));
}

function productToForm(product: CatalogueProducts): ProductForm {
  return {
    name: product.name,
    description: product.description ?? "",
    category_id: product.category_id ?? "",
    brand_id: product.brand_id ?? "",
    product_code: product.product_code ?? "",
    sku: product.sku ?? "",
    barcode: product.barcode ?? "",
    manufacturer: product.manufacturer ?? "",
    model: product.model ?? "",
    purchase_price: product.purchase_price?.toString() ?? "",
    selling_price: product.selling_price?.toString() ?? "",
    wholesale_price: product.wholesale_price?.toString() ?? "",
    discount_type: product.discount_type ?? "",
    discount_value: product.discount_value?.toString() ?? "",
    tax_rate: product.tax_rate?.toString() ?? "",
    tax_inclusive: product.tax_inclusive,
    specifications: JSON.stringify(
      product.specifications ?? {},
      null,
      2,
    ),
    weight: product.weight?.toString() ?? "",
    length: product.dimensions?.length?.toString() ?? "",
    width: product.dimensions?.width?.toString() ?? "",
    height: product.dimensions?.height?.toString() ?? "",
    warranty_period: product.warranty_period?.toString() ?? "",
    expiry_date: product.expiry_date ?? "",
    notes: product.notes ?? "",
  };
}

const FORM_FIELDS = new Set<keyof ProductForm>([
  "name",
  "description",
  "category_id",
  "brand_id",
  "product_code",
  "sku",
  "barcode",
  "manufacturer",
  "model",
  "purchase_price",
  "selling_price",
  "wholesale_price",
  "discount_type",
  "discount_value",
  "tax_rate",
  "tax_inclusive",
  "specifications",
  "weight",
  "length",
  "width",
  "height",
  "warranty_period",
  "expiry_date",
  "notes",
]);

function getFieldFromIssuePath(
  path: PropertyKey[],
): keyof ProductForm | null {
  if (path[0] === "dimensions" && path[1]) {
    const dimension = String(path[1]);

    if (
      dimension === "length" ||
      dimension === "width" ||
      dimension === "height"
    ) {
      return dimension;
    }
  }

  const first = path[0];

  if (
    typeof first === "string" &&
    FORM_FIELDS.has(first as keyof ProductForm)
  ) {
    return first as keyof ProductForm;
  }

  return null;
}

function getValidationErrors(
  issues: Array<{
    path: PropertyKey[];
    message: string;
  }>,
): ProductFormErrors {
  const result: ProductFormErrors = {};

  for (const issue of issues) {
    const field = getFieldFromIssuePath(issue.path);

    if (field && !result[field]) {
      result[field] = issue.message;
    }
  }

  return result;
}

export function useProductForm({
  createProduct,
  updateProduct,
  getProductById,
  measurementUnits,
}: ProductFormMutations) {
  const [isOpen, setIsOpen] = useState(false);
  const [editingProduct, setEditingProduct] =
    useState<CatalogueProducts | null>(null);

  const [form, setForm] = useState<ProductForm>({
    ...INITIAL_FORM,
  });

  const [variants, setVariants] = useState<ProductVariantFormValue[]>(
    [],
  );

  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isLoadingProduct, setIsLoadingProduct] = useState(false);
  const [loadingProductId, setLoadingProductId] = useState<string | null>(null);

  const resetForm = useCallback(() => {
    setEditingProduct(null);
    setForm({ ...INITIAL_FORM });
    setVariants(createInitialVariants(measurementUnits));
    setErrors({});
  }, [measurementUnits]);

  const openCreate = useCallback(() => {
    setEditingProduct(null);
    setForm({ ...INITIAL_FORM });
    setVariants(createInitialVariants(measurementUnits));
    setErrors({});
    setIsOpen(true);
  }, [measurementUnits]);

  const openEdit = useCallback(
    async (product: CatalogueProducts) => {
      setIsLoadingProduct(true);
      setLoadingProductId(product.id);

      try {
        const fullProduct = await getProductById(product.id);

        setEditingProduct(fullProduct);
        setForm(productToForm(fullProduct));
        setVariants(mapProductVariants(fullProduct));
        setErrors({});
        setIsOpen(true);
      } catch (error) {
        toast.error(
          getErrorMessage(error, "Unable to load product details."),
        );
      } finally {
        setIsLoadingProduct(false);
        setLoadingProductId(null);
      }
    },
    [getProductById],
  );

  useEffect(() => {
    if (
      isOpen &&
      !editingProduct &&
      variants.length === 0 &&
      measurementUnits.length > 0
    ) {
      setVariants(createInitialVariants(measurementUnits));
    }
  }, [
    isOpen,
    editingProduct,
    variants.length,
    measurementUnits,
  ]);

  const onOpenChange = useCallback(
    (next: boolean) => {
      if (isSubmitting || isLoadingProduct) return;

      setIsOpen(next);

      if (!next) {
        resetForm();
      }
    },
    [isSubmitting, isLoadingProduct, resetForm],
  );

  const setField = useCallback(
    <K extends keyof ProductForm>(
      field: K,
      value: ProductForm[K],
    ) => {
      setForm((current) => ({
        ...current,
        [field]: value,
      }));

      setErrors((current) => {
        const next = { ...current };
        delete next[field];

        if (field === "discount_type") {
          delete next.discount_value;
        }

        return next;
      });
    },
    [],
  );

  const submit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setErrors({});

      let payload: ReturnType<typeof getProductPayload>;

      try {
        payload = getProductPayload(form);
      } catch (error) {
        setErrors({
          specifications: getErrorMessage(
            error,
            "Invalid product specifications.",
          ),
        });
        return;
      }

      const completePayload = {
        ...payload,
        variants: getVariantPayload(variants),
      };

      if (editingProduct) {
        const validation =
          updateCatalogueProductsSchema.safeParse(completePayload);

        if (!validation.success) {
          const validationErrors = getValidationErrors(
            validation.error.issues,
          );

          setErrors(validationErrors);

          if (Object.keys(validationErrors).length === 0) {
            toast.error(
              validation.error.issues[0]?.message ??
                "Please check the product information.",
            );
          }

          return;
        }

        setIsSubmitting(true);

        try {
          await updateProduct(
            editingProduct.id,
            validation.data as UpdateCatalogueProductsInput,
          );

          toast.success("Product updated successfully.");

          setIsOpen(false);
          resetForm();
        } catch (error) {
          toast.error(
            getErrorMessage(error, "Unable to update product."),
          );
        } finally {
          setIsSubmitting(false);
        }

        return;
      }

      const validation =
        createCatalogueProductsSchema.safeParse(completePayload);

      if (!validation.success) {
        const validationErrors = getValidationErrors(
          validation.error.issues,
        );

        setErrors(validationErrors);

        if (Object.keys(validationErrors).length === 0) {
          toast.error(
            validation.error.issues[0]?.message ??
              "Please check the product information.",
          );
        }

        return;
      }

      setIsSubmitting(true);

      try {
        await createProduct(
          validation.data as CreateCatalogueProductsInput,
        );

        toast.success("Product created successfully.");

        setIsOpen(false);
        resetForm();
      } catch (error) {
        toast.error(
          getErrorMessage(error, "Unable to create product."),
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      form,
      variants,
      editingProduct,
      createProduct,
      updateProduct,
      resetForm,
    ],
  );

  return {
    isOpen,
    editingProduct,
    form,
    variants,
    errors,
    isSubmitting,
    isLoadingProduct,
    openCreate,
    openEdit,
    onOpenChange,
    setField,
    setVariants,
    submit,
    loadingProductId
  };
}
