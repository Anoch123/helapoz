
import { z } from "zod";

export const createOpeningStockSchema = z.object({
  variantId: z
    .string()
    .trim()
    .min(1, "Please select at lease 1 product."),

  unitId: z
    .string()
    .trim()
    .min(1, "Please select a unit."),

  quantity: z
    .string()
    .trim()
    .min(1, "Please enter a quantity.")
    .regex(
      /^(?:\d+\.?\d*|\.\d+)$/,
      "Enter a valid positive quantity.",
    )
    .refine(
      (value) => Number.isFinite(Number(value)) && Number(value) > 0,
      "Quantity must be greater than zero.",
    ),

  notes: z
    .string()
    .trim()
    .max(1000, "Notes cannot exceed 1,000 characters.")
    .optional()
    .default(""),
});

export type CreateOpeningStockFormValues = z.infer<
  typeof createOpeningStockSchema
>;
