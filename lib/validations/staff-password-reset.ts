import { z } from "zod";

export const DEFAULT_MIN_PASSWORD_LENGTH = 8;

export function buildPasswordResetSchemas(
  minLength: number = DEFAULT_MIN_PASSWORD_LENGTH,
) {
  const newPassword = z
    .string()
    .min(minLength, `Password must be at least ${minLength} characters.`);

  const form = z
    .object({
      newPassword,
      confirmPassword: z.string().min(1, "Please confirm your password."),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: "Passwords do not match.",
      path: ["confirmPassword"],
    });

  return { newPassword, form };
}

export type PasswordResetValues = z.infer<
  ReturnType<typeof buildPasswordResetSchemas>["form"]
>;