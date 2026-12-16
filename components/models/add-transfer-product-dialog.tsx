"use client";

import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import type {
  StockTransferVariant,
} from "@/hooks/use-stock-transfers";

type Props = {
  open: boolean;
  variants: StockTransferVariant[];
  submitting: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: {
    variantId: string;
    quantity: string;
  }) => Promise<{ success: boolean }>;
};

export function AddTransferProductDialog({
  open,
  variants,
  submitting,
  onOpenChange,
  onSubmit,
}: Props) {
  const [variantId, setVariantId] = useState("");
  const [quantity, setQuantity] = useState("1");

  const availableVariants = variants.filter(
    (variant) => variant.canTransfer,
  );

  const selectedVariant = availableVariants.find(
    (variant) => variant.id === variantId,
  );

  const validQuantity =
    /^\d{1,14}(\.\d{1,4})?$/.test(quantity) &&
    Number.isFinite(Number(quantity)) &&
    Number(quantity) > 0;

  async function handleSubmit() {
    if (!variantId || !validQuantity) return;

    const result = await onSubmit({
      variantId,
      quantity,
    });

    if (result.success) {
      setVariantId("");
      setQuantity("1");
      onOpenChange(false);
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setVariantId("");
      setQuantity("1");
    }

    onOpenChange(nextOpen);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add product to transfer</DialogTitle>
          <DialogDescription>
            Select a product variant and enter the quantity to transfer.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <label className="mb-2 block text-sm font-medium">
              Product
            </label>

            <select
              value={variantId}
              onChange={(event) =>
                setVariantId(event.target.value)
              }
              className="w-full rounded-md border px-3 py-2 text-sm"
            >
              <option value="">Select a product</option>

              {availableVariants.map((variant) => (
                <option key={variant.id} value={variant.id}>
                  {variant.itemName} — {variant.variantName}
                  {variant.sku ? ` (${variant.sku})` : ""}
                </option>
              ))}
            </select>

            {availableVariants.length === 0 && (
              <p className="mt-2 text-xs text-amber-700">
                No transferable products are currently available.
              </p>
            )}
          </div>

          {selectedVariant && (
            <div className="rounded-lg bg-gray-50 p-3 text-sm">
              <p className="font-medium text-gray-800">
                {selectedVariant.itemName}
              </p>

              <p className="mt-1 text-xs text-gray-500">
                Unit:{" "}
                {selectedVariant.baseUnit?.symbol ?? "Not specified"}
              </p>
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-medium">
              Quantity
            </label>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0.0001"
                step="0.0001"
                value={quantity}
                onChange={(event) =>
                  setQuantity(event.target.value)
                }
                className="w-full rounded-md border px-3 py-2 text-sm"
              />

              <span className="min-w-12 text-sm text-gray-500">
                {selectedVariant?.baseUnit?.symbol ?? ""}
              </span>
            </div>

            {!validQuantity && (
              <p className="mt-1 text-xs text-red-600">
                Enter a quantity greater than zero with up to four
                decimal places.
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <button
            type="button"
            onClick={() => handleOpenChange(false)}
            className="rounded-md border px-4 py-2 text-sm"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={
              submitting ||
              !variantId ||
              !validQuantity
            }
            onClick={() => void handleSubmit()}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            Add product
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}