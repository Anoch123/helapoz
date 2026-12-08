
"use client";

import { useCallback, useState } from "react";
import type { FormEvent } from "react";
import { toast } from "sonner";

import type {
  CatalogueItem,
  CreateCatalogueItemInput,
  UpdateCatalogueItemInput,
} from "@/lib/types/helper.type";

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

interface ProductFormMutations {
  createProduct: (
    input: CreateCatalogueItemInput,
  ) => Promise<CatalogueItem>;

  updateProduct: (
    id: string,
    input: UpdateCatalogueItemInput,
  ) => Promise<CatalogueItem>;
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

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

function validateOptionalNumber(
  value: string,
  label: string,
  options: {
    integer?: boolean;
    max?: number;
  } = {},
): string | null {
  if (!value.trim()) return null;

  const number = Number(value);

  if (!Number.isFinite(number) || number < 0) {
    return `${label} must be a valid non-negative number.`;
  }

  if (options.integer && !Number.isInteger(number)) {
    return `${label} must be a whole number.`;
  }

  if (options.max !== undefined && number > options.max) {
    return `${label} cannot exceed ${options.max}.`;
  }

  return null;
}

function parseSpecifications(value: string): Record<string, string> {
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

    result[key.trim()] = item.trim();
  }

  return result;
}

function getProductPayload(
  form: ProductForm,
): CreateCatalogueItemInput {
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

    discount_type: form.discount_type
      ? (form.discount_type as "PERCENTAGE" | "FIXED")
      : null,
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

function productToForm(product: CatalogueItem): ProductForm {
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

export function useProductForm({
  createProduct,
  updateProduct,
}: ProductFormMutations) {
  const [isOpen, setIsOpen] = useState(false);
  const [editingProduct, setEditingProduct] =
    useState<CatalogueItem | null>(null);

  const [form, setForm] = useState<ProductForm>(INITIAL_FORM);
  const [nameError, setNameError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const open = useCallback((product: CatalogueItem | null) => {
    setEditingProduct(product);

    setForm(
      product
        ? productToForm(product)
        : { ...INITIAL_FORM },
    );

    setNameError(null);
    setIsOpen(true);
  }, []);

  const onOpenChange = useCallback(
    (next: boolean) => {
      if (isSubmitting) return;

      setIsOpen(next);

      if (!next) {
        setEditingProduct(null);
        setNameError(null);
      }
    },
    [isSubmitting],
  );

  const setField = useCallback(
    <K extends keyof ProductForm>(
      field: K,
      value: ProductForm[K],
    ) => {
      if (field === "name") {
        setNameError(null);
      }

      setForm((current) => ({
        ...current,
        [field]: value,
      }));
    },
    [],
  );

  const submit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();

      setNameError(null);

      if (form.name.trim().length < 2) {
        setNameError("Product name must contain at least 2 characters.");
        return;
      }

      const numericFields: {
        field:
          | "purchase_price"
          | "selling_price"
          | "wholesale_price"
          | "discount_value"
          | "tax_rate"
          | "weight"
          | "length"
          | "width"
          | "height"
          | "warranty_period";
        label: string;
        integer?: boolean;
        max?: number;
      }[] = [
        { field: "purchase_price", label: "Purchase price" },
        { field: "selling_price", label: "Selling price" },
        { field: "wholesale_price", label: "Wholesale price" },
        { field: "discount_value", label: "Discount value" },
        { field: "tax_rate", label: "Tax rate", max: 100 },
        { field: "weight", label: "Weight" },
        { field: "length", label: "Length" },
        { field: "width", label: "Width" },
        { field: "height", label: "Height" },
        {
          field: "warranty_period",
          label: "Warranty period",
          integer: true,
        },
      ];

      for (const item of numericFields) {
        const validationError = validateOptionalNumber(
          form[item.field],
          item.label,
          {
            integer: item.integer,
            max: item.max,
          },
        );

        if (validationError) {
          toast.error(validationError);
          return;
        }
      }

      if (
        form.discount_type === "PERCENTAGE" &&
        nullableNumber(form.discount_value) !== null &&
        Number(form.discount_value) > 100
      ) {
        toast.error("Percentage discount cannot exceed 100%.");
        return;
      }

      if (
        form.discount_value.trim() &&
        !form.discount_type
      ) {
        toast.error("Please select a discount type.");
        return;
      }

      let payload: CreateCatalogueItemInput;

      try {
        payload = getProductPayload(form);
      } catch (error) {
        toast.error(
          getErrorMessage(error, "Invalid product specifications."),
        );
        return;
      }

      setIsSubmitting(true);

      try {
        if (editingProduct) {
          await updateProduct(editingProduct.id, payload);
          toast.success("Product updated successfully.");
        } else {
          await createProduct(payload);
          toast.success("Product created successfully.");
        }

        setIsOpen(false);
        setEditingProduct(null);
        setForm({ ...INITIAL_FORM });
      } catch (error) {
        toast.error(
          getErrorMessage(error, "Unable to save product."),
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [form, editingProduct, createProduct, updateProduct],
  );

  return {
    isOpen,
    editingProduct,
    form,
    nameError,
    isSubmitting,
    openCreate: () => open(null),
    openEdit: open,
    onOpenChange,
    setField,
    submit,
  };
}
