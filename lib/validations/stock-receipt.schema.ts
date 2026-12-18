
import { z } from "zod";

export const createStockReceiptSchema = z.object({
  variantId: z.string().trim().min(1, "Please select a product to continue."),
  unitId: z.string().trim().min(1, "Please select a unit for the product."),

  quantity: z
    .string()
    .trim()
    .min(1, "Please enter a quantity.")
    .regex(
      /^\d{1,14}(\.\d{1,4})?$/,
      "Enter a valid quantity with up to 4 decimal places.",
    )
    .refine(
      (value) => Number.isFinite(Number(value)) && Number(value) > 0,
      "Quantity must be greater than zero.",
    ),

  referenceType: z
    .string()
    .trim()
    .max(100, "Reference type cannot exceed 100 characters.")
    .nullable()
    .optional(),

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

export type CreateStockReceiptFormValues = z.infer<
  typeof createStockReceiptSchema
>;
