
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

/**
 * Base product schema.
 * Keep this schema free from refinements so it can be reused
 * for both create and update validation.
 */
const catalogueItemBaseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Product name must contain at least 2 characters.")
    .max(150, "Product name cannot exceed 150 characters."),

  description: optionalText(5000),
  category_id: z.string().uuid().nullable().optional(),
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

/**
 * Shared discount validation.
 */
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

/**
 * Create product validation.
 */
export const createCatalogueItemSchema =
  catalogueItemBaseSchema.superRefine(validateDiscount);

/**
 * Update product validation.
 *
 * Apply partial() to the base object BEFORE adding refinements.
 */
export const updateCatalogueItemSchema =
  catalogueItemBaseSchema
    .partial()
    .superRefine(validateDiscount);

export type CreateCatalogueItemSchemaInput = z.infer<
  typeof createCatalogueItemSchema
>;

export type UpdateCatalogueItemSchemaInput = z.infer<
  typeof updateCatalogueItemSchema
>;
