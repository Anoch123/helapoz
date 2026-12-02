
import { z } from "zod";

import {
  CATEGORY_DESCRIPTION_MAX_LENGTH,
  CATEGORY_NAME_MAX_LENGTH,
} from "@/lib/constants/helper-constants";

export const catalogueCategoryNameSchema = z
  .string()
  .trim()
  .min(2, "Category name must contain at least 2 characters.")
  .max(
    CATEGORY_NAME_MAX_LENGTH,
    `Category name cannot exceed ${CATEGORY_NAME_MAX_LENGTH} characters.`
  );

const categoryFields = {
  name: catalogueCategoryNameSchema,
  description: z
    .string()
    .trim()
    .max(
      CATEGORY_DESCRIPTION_MAX_LENGTH,
      `Description cannot exceed ${CATEGORY_DESCRIPTION_MAX_LENGTH} characters.`
    )
    .nullable()
    .optional(),
  parent_id: z.string().uuid().nullable().optional(),
  image_path: z.string().trim().max(1000).nullable().optional(),
};

// Create category
export const createCatalogueCategorySchema = z.object(
  categoryFields
);

// Update category details only
export const updateCatalogueCategorySchema = z
  .object({
    ...categoryFields,
    name: catalogueCategoryNameSchema.optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one category detail must be provided."
  );

// Update category status only
export const updateCatalogueCategoryStatusSchema = z
  .object({
    status: z.enum(["ACTIVE", "ARCHIVED"]),
  })
  .strict();

export type CreateCatalogueCategorySchema = z.infer<
  typeof createCatalogueCategorySchema
>;

export type UpdateCatalogueCategorySchema = z.infer<
  typeof updateCatalogueCategorySchema
>;

export type UpdateCatalogueCategoryStatusSchema = z.infer<
  typeof updateCatalogueCategoryStatusSchema
>;
