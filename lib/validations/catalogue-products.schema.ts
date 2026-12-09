
import { z } from "zod";

const optionalText = (max: number) =>
  z.string().trim().max(max).nullable().optional();

const optionalPrice = z
  .number()
  .finite()
  .min(0, "Value cannot be negative.")
  .nullable()
  .optional();

const dimensionsSchema = z
  .object({
    length: z.number().min(0).optional(),
    width: z.number().min(0).optional(),
    height: z.number().min(0).optional(),
  })
  .default({});

const specificationsSchema = z
  .record(z.string(), z.string().trim().max(1000))
  .default({});

const catalogueProductsBaseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Product name must contain at least 2 characters.")
    .max(150, "Product name cannot exceed 150 characters."),

  description: optionalText(5000),

  // Category is mandatory. Brand is optional.
  category_id: z.string().uuid("Please select a category."),
  brand_id: z.string().uuid().nullable().optional(),

  product_code: optionalText(80),
  sku: optionalText(80),
  barcode: optionalText(100),
  manufacturer: optionalText(150),
  model: optionalText(100),

  purchase_price: optionalPrice,
  selling_price: optionalPrice,
  wholesale_price: optionalPrice,

  discount_type: z
    .enum(["PERCENTAGE", "FIXED"])
    .nullable()
    .optional(),

  discount_value: optionalPrice,

  tax_rate: z
    .number()
    .finite()
    .min(0)
    .max(100, "Tax rate cannot exceed 100%.")
    .nullable()
    .optional(),

  tax_inclusive: z.boolean().default(false),

  specifications: specificationsSchema,
  weight: optionalPrice,
  dimensions: dimensionsSchema,

  warranty_period: z
    .number()
    .int()
    .min(0)
    .nullable()
    .optional(),

  expiry_date: z
    .string()
    .date()
    .nullable()
    .optional(),

  notes: optionalText(5000),
});

function hasText(value?: string | null) {
  return typeof value === "string" && value.trim().length > 0;
}

function validateProductRequirements(
  data: {
    category_id?: string | null;
    product_code?: string | null;
    sku?: string | null;
    purchase_price?: number | null;
    selling_price?: number | null;
    wholesale_price?: number | null;
  },
  ctx: z.RefinementCtx,
) {
  // At least one price is required.
  const hasPrice =
    data.purchase_price != null ||
    data.selling_price != null ||
    data.wholesale_price != null;

  const priceFields = [
    "purchase_price",
    "selling_price",
    "wholesale_price",
  ] as const;

  const priceWasProvided = priceFields.some((field) =>
    Object.prototype.hasOwnProperty.call(data, field),
  );

  if (priceWasProvided && !hasPrice) {
    ctx.addIssue({
      code: "custom",
      path: ["selling_price"],
      message: "Enter at least one product price.",
    });
  }

  // At least one product identifier is required.
  const hasIdentifier =
    hasText(data.product_code) || hasText(data.sku);

  const identifierWasProvided =
    Object.prototype.hasOwnProperty.call(data, "product_code") ||
    Object.prototype.hasOwnProperty.call(data, "sku");

  if (identifierWasProvided && !hasIdentifier) {
    ctx.addIssue({
      code: "custom",
      path: ["product_code"],
      message: "Enter either a Product Code or SKU.",
    });
  }
}

function validateDiscount(
  data: {
    discount_type?: "PERCENTAGE" | "FIXED" | null;
    discount_value?: number | null;
  },
  ctx: z.RefinementCtx,
) {
  if (
    data.discount_type === "PERCENTAGE" &&
    data.discount_value != null &&
    data.discount_value > 100
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["discount_value"],
      message: "Percentage discount cannot exceed 100%.",
    });
  }

  if (
    data.discount_value != null &&
    data.discount_type == null
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["discount_type"],
      message: "Select a discount type.",
    });
  }
}

function validateProduct(
  data: z.infer<typeof catalogueProductsBaseSchema>,
  ctx: z.RefinementCtx,
) {
  validateProductRequirements(data, ctx);
  validateDiscount(data, ctx);
}

// CREATE
export const createCatalogueProductsSchema =
  catalogueProductsBaseSchema.superRefine(validateProduct);

// UPDATE
export const updateCatalogueProductsSchema =
  catalogueProductsBaseSchema
    .partial()
    .superRefine((data, ctx) => {
      validateProductRequirements(data, ctx);
      validateDiscount(data, ctx);
    });

export type CreateCatalogueProductsSchemaInput = z.infer<
  typeof createCatalogueProductsSchema
>;

export type UpdateCatalogueProductsSchemaInput = z.infer<
  typeof updateCatalogueProductsSchema
>;
