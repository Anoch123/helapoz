import { z } from "zod";

import {
  CATEGORY_DESCRIPTION_MAX_LENGTH,
} from "@/lib/constants/helper-constants";

export const catalogueBrandNameSchema = z
  .string()
  .trim()
  .min(2, "Brand name must contain at least 2 characters.")
  .max(100, "Brand name cannot exceed 100 characters.");

const brandFields = {
  name: catalogueBrandNameSchema,

  description: z
    .string()
    .trim()
    .max(
      CATEGORY_DESCRIPTION_MAX_LENGTH,
      `Description cannot exceed ${CATEGORY_DESCRIPTION_MAX_LENGTH} characters.`
    )
    .nullable()
    .optional(),
};

export const createCatalogueBrandSchema = z
  .object(brandFields)
  .strict();

export const updateCatalogueBrandSchema = z
  .object({
    ...brandFields,
    name: catalogueBrandNameSchema.optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one brand detail must be provided."
  );

export const updateCatalogueBrandStatusSchema = z
  .object({
    status: z.enum(["ACTIVE", "ARCHIVED"]),
  })
  .strict();

export type CreateCatalogueBrandSchema = z.infer<
  typeof createCatalogueBrandSchema
>;

export type UpdateCatalogueBrandSchema = z.infer<
  typeof updateCatalogueBrandSchema
>;

export type UpdateCatalogueBrandStatusSchema = z.infer<
  typeof updateCatalogueBrandStatusSchema
>;