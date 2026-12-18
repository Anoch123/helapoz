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

import { isValidTransferQuantity } from "./stock-transfer-items-table";
import { IconSVG } from "../../layouts/page-kit";
import { emeraldButton, HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import { StockTransferVariant } from "@/lib/types/helper.type";
import { Can } from "../../auth/access-control";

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

  const available = variants.filter(
    (variant) => variant.canTransfer && !addedVariantIds.includes(variant.id),
  );
  const selected = available.find((variant) => variant.id === variantId);
  const valid = isValidTransferQuantity(quantity);
  const showError = quantity.trim() !== "" && !valid;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !valid) return;

    const result = await onSubmit({ variantId, quantity });

    if (result.success) {
      setVariantId("");
      setQuantity("1");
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
        <form onSubmit={handleSubmit} className="mt-5">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem_auto] sm:items-end">
            <div className="min-w-0 space-y-2">
              <Label htmlFor="transfer-variant">Product variant</Label>
              <Select
                value={variantId}
                onValueChange={(value) => setVariantId(value ?? "")}
                disabled={submitting}
              >
                <SelectTrigger id="transfer-variant" className="w-full">
                  <SelectValue placeholder="Select product variant">
                    {selected ? variantLabel(selected) : undefined}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {available.map((variant) => (
                    <SelectItem key={variant.id} value={variant.id}>
                      {variantLabel(variant)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="transfer-quantity">Quantity</Label>
              <Input
                id="transfer-quantity"
                type="number"
                min="0.0001"
                step="0.0001"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                disabled={submitting}
                placeholder="0"
                aria-invalid={showError}
              />
            </div>

            <Can permissions={HELAPOZ_PERMISSIONS.INVENTORY_TRANSFERS_ADD_PRODUCT}>
              <Button
                type="submit"
                disabled={submitting || !selected || !valid}
                className={emeraldButton}
              >
                <IconSVG>
                  <path d="M12 5v14M5 12h14" />
                </IconSVG>
                Add product
              </Button>
            </Can>
          </div>

          {showError && (
            <p className="mt-2 text-xs text-destructive">
              Enter a number greater than 0, with up to 14 digits and 4 decimal
              places.
            </p>
          )}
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
