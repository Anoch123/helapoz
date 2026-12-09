
import { z } from "zod";

/**
 * Optional text:
 * - trims whitespace
 * - accepts null / undefined
 * - converts an empty string into null
 */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .optional()
    .transform((value) => (value === "" ? null : value));

const optionalPrice = z
  .number()
  .finite()
  .min(0, "Value cannot be negative.")
  .nullable()
  .optional();

const dimensionsSchema = z
  .object({
    length: z.number().finite().min(0).optional(),
    width: z.number().finite().min(0).optional(),
    height: z.number().finite().min(0).optional(),
  })
  .default({});

const specificationsSchema = z
  .record(z.string(), z.string().trim().max(1000))
  .default({});

/* -------------------------------------------------------------------------- */
/* Variant schemas                                                            */
/* -------------------------------------------------------------------------- */

const catalogueVariantAttributeSchema = z.object({
  attribute_name: z
    .string()
    .trim()
    .min(1, "Attribute name is required.")
    .max(100),

  attribute_value: z
    .string()
    .trim()
    .min(1, "Attribute value is required.")
    .max(100),
});

const catalogueVariantUnitSchema = z.object({
  unit_id: z.string().uuid("Select a valid measurement unit."),

  conversion_factor: z
    .number()
    .finite()
    .positive("Conversion factor must be greater than zero."),

  is_sellable: z.boolean().default(true),

  is_purchasable: z.boolean().default(true),
});

const catalogueProductVariantSchema = z
  .object({
    // Existing variant ID when editing. Omit for a new variant.
    id: z.string().uuid().optional(),

    variant_name: z
      .string()
      .trim()
      .min(1, "Variant name is required.")
      .max(150),

    sku: optionalText(80),

    barcode: optionalText(100),

    cost_price: optionalPrice,

    // The base unit for this variant.
    unit_id: z.string().uuid("Select a base measurement unit."),

    attributes: z.array(catalogueVariantAttributeSchema).default([]),

    // Additional units are conversions from the base unit.
    additional_units: z.array(catalogueVariantUnitSchema).default([]),
  })
  .superRefine((variant, ctx) => {
    const unitIds = [
      variant.unit_id,
      ...variant.additional_units.map((unit) => unit.unit_id),
    ];

    if (new Set(unitIds).size !== unitIds.length) {
      ctx.addIssue({
        code: "custom",
        path: ["additional_units"],
        message: "A measurement unit cannot be added more than once.",
      });
    }

    const attributeNames = variant.attributes.map((attribute) =>
      attribute.attribute_name.trim().toLowerCase(),
    );

    if (new Set(attributeNames).size !== attributeNames.length) {
      ctx.addIssue({
        code: "custom",
        path: ["attributes"],
        message: "An attribute cannot be repeated within a variant.",
      });
    }

    const hasInvalidAdditionalUnit = variant.additional_units.some(
      (unit) => !unit.is_sellable && !unit.is_purchasable,
    );

    if (hasInvalidAdditionalUnit) {
      ctx.addIssue({
        code: "custom",
        path: ["additional_units"],
        message: "An additional unit must be sellable or purchasable.",
      });
    }
  });

const catalogueProductVariantsSchema = z
  .array(catalogueProductVariantSchema)
  .min(1, "Add at least one product variant.")
  .superRefine((variants, ctx) => {
    const names = variants.map((variant) =>
      variant.variant_name.trim().toLowerCase(),
    );

    if (new Set(names).size !== names.length) {
      ctx.addIssue({
        code: "custom",
        path: [],
        message: "Variant names must be unique.",
      });
    }

    const variantIds = variants
      .map((variant) => variant.id)
      .filter((id): id is string => Boolean(id));

    if (new Set(variantIds).size !== variantIds.length) {
      ctx.addIssue({
        code: "custom",
        path: [],
        message: "A variant cannot be included more than once.",
      });
    }
  });

/* -------------------------------------------------------------------------- */
/* Product base schema                                                        */
/* -------------------------------------------------------------------------- */

const catalogueProductsBaseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Product name must contain at least 2 characters.")
    .max(150, "Product name cannot exceed 150 characters."),

  description: optionalText(5000),

  // Category is mandatory when creating a product.
  // Brand is optional.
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

  discount_type: z.enum(["PERCENTAGE", "FIXED"]).nullable().optional(),

  discount_value: optionalPrice,

  tax_rate: z
    .number()
    .finite()
    .min(0, "Tax rate cannot be negative.")
    .max(100, "Tax rate cannot exceed 100%.")
    .nullable()
    .optional(),

  tax_inclusive: z.boolean().default(false),

  specifications: specificationsSchema,

  weight: optionalPrice,

  dimensions: dimensionsSchema,

  warranty_period: z.number().int().min(0).nullable().optional(),

  expiry_date: z.string().date().nullable().optional(),

  // Required on create. Optional on partial update.
  variants: catalogueProductVariantsSchema,

  notes: optionalText(5000),
});

/* -------------------------------------------------------------------------- */
/* Shared validation helpers                                                  */
/* -------------------------------------------------------------------------- */

function hasText(value?: string | null): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

type ProductCommercialFields = {
  product_code?: string | null;
  sku?: string | null;
  purchase_price?: number | null;
  selling_price?: number | null;
  wholesale_price?: number | null;
};

function validateProductRequirements(
  data: ProductCommercialFields,
  ctx: z.RefinementCtx,
) {
  const hasPrice =
    data.purchase_price != null ||
    data.selling_price != null ||
    data.wholesale_price != null;

  if (!hasPrice) {
    ctx.addIssue({
      code: "custom",
      path: ["selling_price"],
      message: "Enter at least one product price.",
    });
  }

  const hasIdentifier =
    hasText(data.product_code) || hasText(data.sku);

  if (!hasIdentifier) {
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
  requireDiscountType = true,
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
    requireDiscountType &&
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

/* -------------------------------------------------------------------------- */
/* CREATE validation                                                          */
/* -------------------------------------------------------------------------- */

export const createCatalogueProductsSchema =
  catalogueProductsBaseSchema.superRefine((data, ctx) => {
    validateProductRequirements(data, ctx);
    validateDiscount(data, ctx);
  });

/* -------------------------------------------------------------------------- */
/* UPDATE validation                                                          */
/* -------------------------------------------------------------------------- */

const updateCatalogueProductsBaseSchema =
  catalogueProductsBaseSchema.partial();

export const updateCatalogueProductsSchema =
  updateCatalogueProductsBaseSchema.superRefine((data, ctx) => {
    /*
     * A partial update cannot reliably validate the final price or identifier
     * using only the submitted fields. The service must merge these values
     * with the existing database record and validate the resulting product.
     *
     * We can still validate a percentage discount when both fields are
     * included in the update request.
     */
    validateDiscount(data, ctx);
  });

/* -------------------------------------------------------------------------- */
/* Final-state validation for service layer                                  */
/* -------------------------------------------------------------------------- */

/**
 * Use this after merging an update payload with the existing database record.
 * This ensures an update cannot leave a product without a price or identifier.
 */
export const catalogueProductCommercialRequirementsSchema = z
  .object({
    product_code: optionalText(80),
    sku: optionalText(80),
    purchase_price: optionalPrice,
    selling_price: optionalPrice,
    wholesale_price: optionalPrice,
  })
  .superRefine((data, ctx) => {
    validateProductRequirements(data, ctx);
  });

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type CreateCatalogueProductsSchemaInput = z.infer<
  typeof createCatalogueProductsSchema
>;

export type UpdateCatalogueProductsSchemaInput = z.infer<
  typeof updateCatalogueProductsSchema
>;

export type CatalogueProductVariantSchemaInput = z.infer<
  typeof catalogueProductVariantSchema
>;

export type CatalogueProductCommercialRequirementsInput = z.infer<
  typeof catalogueProductCommercialRequirementsSchema
>;
