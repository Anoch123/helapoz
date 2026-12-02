
"use client";

import { useState } from "react";
import {
  createShopUserSchema,
  type CreateShopUserInput,
} from "@/lib/validations/shop-user.validation";

type StaffFormValues = {
  displayName: string;
  email: string;
  phone: string;
  password: string;
};

type StaffFormErrors = Partial<
  Record<keyof StaffFormValues, string>
>;

type UseStaffFormProps = {
  createStaff: (input: CreateShopUserInput) => Promise<unknown>;
};

const INITIAL_FORM: StaffFormValues = {
  displayName: "",
  email: "",
  phone: "",
  password: "",
};

export function useStaffForm({ createStaff }: UseStaffFormProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState<StaffFormValues>(INITIAL_FORM);
  const [errors, setErrors] = useState<StaffFormErrors>({});

  function openCreate() {
    setForm(INITIAL_FORM);
    setErrors({});
    setIsOpen(true);
  }

  function onOpenChange(open: boolean) {
    if (isSubmitting) return;

    setIsOpen(open);

    if (!open) {
      setForm(INITIAL_FORM);
      setErrors({});
    }
  }

  function setField<K extends keyof StaffFormValues>(
    field: K,
    value: StaffFormValues[K],
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setErrors((current) => ({
      ...current,
      [field]: undefined,
    }));
  }

  async function submit() {
    if (isSubmitting) return;

    const validation = createShopUserSchema.safeParse({
      displayName: form.displayName,
      email: form.email,
      phone: form.phone.trim() || undefined,
      password: form.password,
    });

    if (!validation.success) {
      const fieldErrors: StaffFormErrors = {};

      for (const issue of validation.error.issues) {
        const field = issue.path[0] as keyof StaffFormValues;

        if (!fieldErrors[field]) {
          fieldErrors[field] = issue.message;
        }
      }

      setErrors(fieldErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      await createStaff(validation.data);

      setIsOpen(false);
      setForm(INITIAL_FORM);
      setErrors({});
    } catch {
      // The createStaff mutation handles the API error toast.
    } finally {
      setIsSubmitting(false);
    }
  }

  return {
    isOpen,
    isSubmitting,
    form,
    errors,
    openCreate,
    onOpenChange,
    setField,
    submit,
  };
}
