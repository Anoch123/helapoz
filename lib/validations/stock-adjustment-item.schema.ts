
import { z } from "zod";

const quantityDeltaSchema = z
  .string()
  .trim()
  .regex(
    /^-?\d{1,14}(\.\d{1,4})?$/,
    "Enter a number with up to 14 integer digits and 4 decimal places.",
  )
  .refine(
    (value) => Number.isFinite(Number(value)) && Number(value) !== 0,
    "Quantity change must be greater than zero or less than zero.",
  );

const notesSchema = z
  .string()
  .trim()
  .max(1000, "Notes cannot exceed 1,000 characters.")
  .nullable();

export const addStockAdjustmentItemSchema = z.object({
  variantId: z.string().trim().min(1, "Please select a product."),
  quantityDelta: quantityDeltaSchema,
  notes: notesSchema,
});

export const updateStockAdjustmentItemSchema = z.object({
  quantityDelta: quantityDeltaSchema,
  notes: notesSchema,
});

export type AddStockAdjustmentItemValues = z.infer<
  typeof addStockAdjustmentItemSchema
>;

export type UpdateStockAdjustmentItemValues = z.infer<
  typeof updateStockAdjustmentItemSchema
>;
