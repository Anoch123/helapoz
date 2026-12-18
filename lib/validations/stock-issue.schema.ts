
import { z } from "zod";

export const createStockIssueSchema = z.object({
  variantId: z.string().trim().min(1, "Please select a product."),

  unitId: z.string().trim().min(1, "Please select an issue unit."),

  quantity: z
    .string()
    .trim()
    .min(1, "Please enter an issue quantity.")
    .regex(
      /^\d{1,14}(\.\d{1,4})?$/,
      "Enter a valid quantity with up to 4 decimal places.",
    )
    .refine(
      (value) => Number.isFinite(Number(value)) && Number(value) > 0,
      "Quantity must be greater than zero.",
    ),

  referenceType: z.enum(
    ["DAMAGE", "INTERNAL_USE", "LOSS", "SAMPLE", "OTHER"],
    {
      error: "Please select an issue reason.",
    },
  ),

  referenceId: z
    .string()
    .trim()
    .uuid("Enter a valid reference ID.")
    .nullable()
    .optional(),

  notes: z
    .string()
    .trim()
    .max(1000, "Notes cannot exceed 1,000 characters.")
    .nullable()
    .optional(),
});

export type CreateStockIssueFormValues = z.infer<
  typeof createStockIssueSchema
>;
