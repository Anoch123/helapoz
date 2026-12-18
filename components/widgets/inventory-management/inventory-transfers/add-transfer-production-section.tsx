
"use client";

import { useState } from "react";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { IconSVG } from "../../layouts/page-kit";

import {
  emeraldButton,
  HELAPOZ_PERMISSIONS,
} from "@/lib/constants/helper-constants";

import { StockTransferVariant } from "@/lib/types/helper.type";
import { Can } from "../../auth/access-control";

import {
  addStockTransferItemSchema,
} from "@/lib/validations/stock-transfer-item.schema";

type Props = {
  variants: StockTransferVariant[];
  addedVariantIds: string[];
  loading: boolean;
  submitting: boolean;
  onSubmit: (input: {
    variantId: string;
    quantity: string;
  }) => Promise<{ success: boolean }>;
};

type FieldErrors = {
  variantId?: string;
  quantity?: string;
};

function variantLabel(variant: StockTransferVariant) {
  const sku = variant.sku ? ` (${variant.sku})` : "";
  return `${variant.itemName} — ${variant.variantName}${sku}`;
}

export function AddTransferProductSection({
  variants,
  addedVariantIds,
  loading,
  submitting,
  onSubmit,
}: Props) {
  const [variantId, setVariantId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const available = variants.filter(
    (variant) =>
      variant.canTransfer && !addedVariantIds.includes(variant.id),
  );

  const selected = available.find(
    (variant) => variant.id === variantId,
  );

  function clearFieldError(field: keyof FieldErrors) {
    setFieldErrors((current) => ({
      ...current,
      [field]: undefined,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const result = addStockTransferItemSchema.safeParse({
      variantId,
      quantity,
    });

    if (!result.success) {
      const errors: FieldErrors = {};

      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof FieldErrors;

        if (!errors[field]) {
          errors[field] = issue.message;
        }
      }

      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});

    const response = await onSubmit(result.data);

    if (response.success) {
      setVariantId("");
      setQuantity("1");
      setFieldErrors({});
    }
  }

  return (
    <section className="rounded-xl border bg-card p-5 md:p-6">
      <h2 className="font-semibold">Add products</h2>

      <p className="mt-1 text-sm text-muted-foreground">
        Choose a product variant and the quantity to move. Quantities use the
        product&apos;s base unit.
      </p>

      {loading ? (
        <div className="mt-5 h-20 animate-pulse rounded-lg bg-muted/40" />
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-5"
        >
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem_auto] sm:items-end">
            <div className="min-w-0 space-y-2">
              <Label htmlFor="transfer-variant">
                Product variant
              </Label>

              <Select
                value={variantId}
                onValueChange={(value) => {
                  setVariantId(value ?? "");
                  clearFieldError("variantId");
                }}
                disabled={submitting}
              >
                <SelectTrigger
                  id="transfer-variant"
                  className={`w-full ${
                    fieldErrors.variantId
                      ? "border-destructive focus:ring-destructive"
                      : ""
                  }`}
                  aria-invalid={!!fieldErrors.variantId}
                >
                  <SelectValue placeholder="Select product variant">
                    {selected ? variantLabel(selected) : undefined}
                  </SelectValue>
                </SelectTrigger>

                <SelectContent>
                  {available.map((variant) => (
                    <SelectItem
                      key={variant.id}
                      value={variant.id}
                    >
                      {variantLabel(variant)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {fieldErrors.variantId && (
                <p className="text-xs text-destructive">
                  {fieldErrors.variantId}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="transfer-quantity">
                Quantity
              </Label>

              <Input
                id="transfer-quantity"
                type="number"
                min="0.0001"
                step="0.0001"
                value={quantity}
                onChange={(event) => {
                  setQuantity(event.target.value);
                  clearFieldError("quantity");
                }}
                disabled={submitting}
                placeholder="0"
                aria-invalid={!!fieldErrors.quantity}
                className={
                  fieldErrors.quantity
                    ? "border-destructive focus-visible:ring-destructive"
                    : ""
                }
              />

              {fieldErrors.quantity && (
                <p className="text-xs text-destructive">
                  {fieldErrors.quantity}
                </p>
              )}
            </div>

            <Can
              permissions={
                HELAPOZ_PERMISSIONS.INVENTORY_TRANSFERS_ADD_PRODUCT
              }
            >
              <Button
                type="submit"
                disabled={submitting}
                className={emeraldButton}
              >
                <IconSVG>
                  <path d="M12 5v14M5 12h14" />
                </IconSVG>
                Add product
              </Button>
            </Can>
          </div>

          <p className="mt-3 text-xs text-muted-foreground">
            Quantity must be greater than zero, with up to 14 integer digits
            and 4 decimal places.
          </p>
        </form>
      )}

      {!loading && available.length === 0 && (
        <p className="mt-4 rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
          No additional eligible product variants are available.
        </p>
      )}
    </section>
  );
}
