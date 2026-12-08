
import { z } from "zod";

const attributeValueSchema = z.object({
  attribute_id: z.string().uuid("Invalid attribute."),
  attribute_value: z
    .string()
    .trim()
    .min(1, "Attribute value is required.")
    .max(200, "Attribute value cannot exceed 200 characters."),
});

const variantPriceSchema = z.object({
  price_list_id: z.string().uuid("Invalid price list."),
  selling_price: z
    .number()
    .finite()
    .min(0, "Selling price cannot be negative."),
});

export const createCatalogueVariantSchema = z.object({
  unit_id: z.string().uuid("Please select a valid measurement unit."),

  variant_name: z
    .string()
    .trim()
    .min(1, "Variant name is required.")
    .max(150, "Variant name cannot exceed 150 characters."),

  sku: z
    .string()
    .trim()
    .max(100, "SKU cannot exceed 100 characters.")
    .nullable()
    .optional(),

  barcode: z
    .string()
    .trim()
    .max(100, "Barcode cannot exceed 100 characters.")
    .nullable()
    .optional(),

  cost_price: z
    .number()
    .finite()
    .min(0, "Cost price cannot be negative.")
    .nullable()
    .optional(),

  is_default: z.boolean().optional(),

  attribute_values: z
    .array(attributeValueSchema)
    .optional(),

  prices: z
    .array(variantPriceSchema)
    .optional(),
}).strict();

export const updateCatalogueVariantSchema =
  createCatalogueVariantSchema
    .partial()
    .strict()
    .refine(
      (data) => Object.keys(data).length > 0,
      "At least one field must be provided.",
    );

export const updateCatalogueVariantStatusSchema = z.object({
  status: z.enum(["ACTIVE", "ARCHIVED"]),
}).strict();

export const createCatalogueItemAttributeSchema = z.object({
  attribute_name: z
    .string()
    .trim()
    .min(1, "Attribute name is required.")
    .max(100, "Attribute name cannot exceed 100 characters."),

  is_required: z.boolean().default(false),

  display_order: z
    .number()
    .int()
    .min(0)
    .default(0),
}).strict();

export const updateCatalogueItemAttributeSchema =
  createCatalogueItemAttributeSchema
    .partial()
    .strict()
    .refine(
      (data) => Object.keys(data).length > 0,
      "At least one field must be provided.",
    );

export type CreateCatalogueVariantSchemaInput =
  z.infer<typeof createCatalogueVariantSchema>;

export type UpdateCatalogueVariantSchemaInput =
  z.infer<typeof updateCatalogueVariantSchema>;

export type CreateCatalogueItemAttributeSchemaInput =
  z.infer<typeof createCatalogueItemAttributeSchema>;

export type UpdateCatalogueItemAttributeSchemaInput =
  z.infer<typeof updateCatalogueItemAttributeSchema>;
