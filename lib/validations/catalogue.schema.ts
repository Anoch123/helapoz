
import { z } from "zod";

export const catalogueCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Category name is required.")
    .max(100, "Category name cannot exceed 100 characters."),

  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters.")
    .nullable()
    .optional(),

  parentId: z.string().uuid().nullable().optional(),

  imagePath: z
    .string()
    .trim()
    .max(1000, "Image path is too long.")
    .nullable()
    .optional(),
});

export const catalogueCategoryUpdateSchema =
  catalogueCategorySchema.partial().refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided.",
    }
  );

export type CatalogueCategoryFormData = z.infer<
  typeof catalogueCategorySchema
>;

export type CatalogueCategoryUpdateFormData = z.infer<
  typeof catalogueCategoryUpdateSchema
>;
