
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import type {
  CatalogueBrand,
  CreateCatalogueBrandInput,
  UpdateCatalogueBrandInput,
} from "@/lib/types/helper.type";

import { getErrorMessage } from "@/lib/utils/helper-functions";
import { createCatalogueBrandSchema } from "@/lib/validations/catalogue-brand.schema";

interface BrandForm {
  name: string;
  description: string;
}

interface BrandFormMutations {
  createBrand: (input: CreateCatalogueBrandInput) => Promise<CatalogueBrand>;
  updateBrand: (
    id: string,
    input: UpdateCatalogueBrandInput
  ) => Promise<CatalogueBrand>;
}

/** State and submit logic for the create / edit brand modal. */
export function useBrandForm({
  createBrand,
  updateBrand,
}: BrandFormMutations) {
  const [isOpen, setIsOpen] = useState(false);
  const [editingBrand, setEditingBrand] =
    useState<CatalogueBrand | null>(null);

  const [form, setForm] = useState<BrandForm>({
    name: "",
    description: "",
  });

  const [nameError, setNameError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function open(brand: CatalogueBrand | null) {
    setEditingBrand(brand);

    setForm(
      brand
        ? {
            name: brand.name,
            description: brand.description ?? "",
          }
        : {
            name: "",
            description: "",
          }
    );

    setNameError(null);
    setIsOpen(true);
  }

  function onOpenChange(next: boolean) {
    if (!isSubmitting) setIsOpen(next);
  }

  function setField<K extends keyof BrandForm>(
    field: K,
    value: BrandForm[K]
  ) {
    if (field === "name") setNameError(null);

    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validation = createCatalogueBrandSchema.safeParse({
      name: form.name,
      description: form.description.trim() || null,
    });

    if (!validation.success) {
      const nameIssue = validation.error.issues.find(
        (issue) => issue.path[0] === "name"
      );

      if (nameIssue) {
        setNameError(nameIssue.message);
      } else {
        toast.error(
          validation.error.issues[0]?.message ?? "Invalid brand data."
        );
      }

      return;
    }

    setNameError(null);
    setIsSubmitting(true);

    try {
      const payload: CreateCatalogueBrandInput = {
        name: validation.data.name,
        description: validation.data.description ?? null,
      };

      if (editingBrand) {
        await updateBrand(editingBrand.id, payload);
        toast.success("Brand updated successfully.");
      } else {
        await createBrand(payload);
        toast.success("Brand created successfully.");
      }

      setIsOpen(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to save brand."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return {
    isOpen,
    editingBrand,
    form,
    nameError,
    isSubmitting,
    openCreate: () => open(null),
    openEdit: (brand: CatalogueBrand) => open(brand),
    onOpenChange,
    setField,
    submit,
  };
}
