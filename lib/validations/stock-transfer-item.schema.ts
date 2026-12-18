
import { z } from "zod";

const transferQuantitySchema = z
  .string()
  .trim()
  .regex(
    /^\d{1,14}(\.\d{1,4})?$/,
    "Enter a quantity with up to 14 integer digits and 4 decimal places.",
  )
  .refine(
    (value) => Number.isFinite(Number(value)) && Number(value) > 0,
    "Quantity must be greater than zero.",
  );

export const addStockTransferItemSchema = z.object({
  variantId: z
    .string()
    .trim()
    .min(1, "Please select a product variant."),

  quantity: transferQuantitySchema,
});

export const updateStockTransferItemSchema = z.object({
  quantity: transferQuantitySchema,
});

export type AddStockTransferItemFormValues = z.infer<
  typeof addStockTransferItemSchema
>;

export type UpdateStockTransferItemFormValues = z.infer<
  typeof updateStockTransferItemSchema
>;
