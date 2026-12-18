
import { z } from "zod";

export const createStockAdjustmentSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Please enter an adjustment reason.")
    .max(200, "Reason cannot exceed 200 characters."),

  notes: z
    .string()
    .trim()
    .max(1000, "Notes cannot exceed 1,000 characters.")
    .nullable()
    .optional(),
});

export type CreateStockAdjustmentFormValues = z.infer<
  typeof createStockAdjustmentSchema
>;
