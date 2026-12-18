
import { z } from "zod";

export const createStockTransferSchema = z
  .object({
    sourceLocationId: z
      .string()
      .trim()
      .min(1, "Please select a source location."),

    destinationLocationId: z
      .string()
      .trim()
      .min(1, "Please select a destination location."),

    notes: z
      .string()
      .trim()
      .max(1000, "Notes cannot exceed 1,000 characters.")
      .nullable()
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.sourceLocationId &&
      data.destinationLocationId &&
      data.sourceLocationId === data.destinationLocationId
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["destinationLocationId"],
        message: "Source and destination locations must be different.",
      });
    }
  });

export type CreateStockTransferFormValues = z.infer<
  typeof createStockTransferSchema
>;
