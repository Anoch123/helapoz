"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IconSVG } from "../../layouts/page-kit";

import {
  StockTransferDetailItem,
  UpdateStockTransferItemInput,
} from "@/lib/types/helper.type";

import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";
import { Can } from "../../auth/access-control";

import { updateStockTransferItemSchema } from "@/lib/validations/stock-transfer-item.schema";

type Props = {
  items: StockTransferDetailItem[];
  canManageDraft: boolean;
  submitting: boolean;
  onUpdate: (
    itemId: string,
    input: UpdateStockTransferItemInput,
  ) => Promise<{ success: boolean }>;
  onRemove: (itemId: string, name: string) => void;
};

export function StockTransferItemsTable({
  items,
  canManageDraft,
  submitting,
  onUpdate,
  onRemove,
}: Props) {
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleQuantityChange(itemId: string, value: string) {
    setEdits((current) => ({
      ...current,
      [itemId]: value,
    }));

    // Clear the error as soon as the new value is valid.
    const result = updateStockTransferItemSchema.safeParse({
      quantity: value,
    });

    if (result.success) {
      setErrors((current) => {
        const next = { ...current };
        delete next[itemId];
        return next;
      });
    }
  }

  async function save(itemId: string) {
    const quantity = edits[itemId];

    if (quantity === undefined) return;

    const result = updateStockTransferItemSchema.safeParse({
      quantity,
    });

    if (!result.success) {
      setErrors((current) => ({
        ...current,
        [itemId]:
          result.error.issues[0]?.message ?? "Please enter a valid quantity.",
      }));
      return;
    }

    setErrors((current) => {
      const next = { ...current };
      delete next[itemId];
      return next;
    });

    const response = await onUpdate(itemId, result.data);

    if (response.success) {
      setEdits((current) => {
        const next = { ...current };
        delete next[itemId];
        return next;
      });
    }
  }

  return (
    <section className="overflow-hidden rounded-xl border bg-card">
      <div className="flex items-center justify-between border-b px-5 py-4">
        <h2 className="font-semibold">Transfer items</h2>

        <span className="text-sm text-muted-foreground">
          {items.length} item{items.length === 1 ? "" : "s"}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <IconSVG className="size-6">
              <path d="M21 8 12 3 3 8l9 5 9-5Z" />
              <path d="M3 8v8l9 5 9-5V8" />
            </IconSVG>
          </div>

          <p className="mt-4 font-medium">No products yet</p>

          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {canManageDraft
              ? "Add a product below to start building this transfer."
              : "No products were added to this transfer."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b text-xs text-muted-foreground">
              <tr>
                <th className="px-5 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">SKU</th>
                <th className="px-4 py-3 font-medium">Quantity</th>

                {canManageDraft && (
                  <th className="px-5 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y">
              {items.map((item) => {
                const variant = item.variant;
                const edited = edits[item.id];
                const current = edited ?? String(item.quantity);

                const changed =
                  edited !== undefined &&
                  Number(edited) !== Number(item.quantity);

                const error = errors[item.id];

                const name = `${variant?.itemName ?? "Unavailable product"} — ${
                  variant?.variant_name ?? "Unavailable variant"
                }`;

                return (
                  <tr key={item.id} className="hover:bg-muted/30">
                    <td className="min-w-48 px-5 py-3">
                      <p className="font-medium">
                        {variant?.itemName ?? "Unavailable product"}
                      </p>

                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {variant?.variant_name ?? "Unavailable variant"}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      {variant?.sku ? (
                        <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                          {variant.sku}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      {canManageDraft ? (
                        <div className="w-36">
                          <div className="relative">
                            <Input
                              type="number"
                              min="0.0001"
                              step="0.0001"
                              value={current}
                              onChange={(event) =>
                                handleQuantityChange(
                                  item.id,
                                  event.target.value,
                                )
                              }
                              disabled={submitting}
                              aria-label={`Quantity for ${name}`}
                              aria-invalid={!!error}
                              className={`${variant?.baseUnit ? "pr-12" : ""} ${
                                changed && !error ? "border-emerald-600" : ""
                              } ${
                                error
                                  ? "border-destructive focus-visible:ring-destructive"
                                  : ""
                              }`}
                            />

                            {variant?.baseUnit?.symbol && (
                              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                                {variant.baseUnit.symbol}
                              </span>
                            )}
                          </div>

                          {error && (
                            <p className="mt-1 text-xs text-destructive">
                              {error}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="font-semibold tabular-nums">
                          {item.quantity}{" "}
                          <span className="font-normal text-muted-foreground">
                            {variant?.baseUnit?.symbol ?? ""}
                          </span>
                        </span>
                      )}
                    </td>

                    {canManageDraft && (
                      <td className="whitespace-nowrap px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Can
                            permissions={
                              HELAPOZ_PERMISSIONS.INVENTORY_TRANSFERS_ITEMS_UPDATE
                            }
                          >
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => void save(item.id)}
                              disabled={submitting || !changed}
                              className="text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400"
                            >
                              Save
                            </Button>
                          </Can>
                          <Can
                            permissions={
                              HELAPOZ_PERMISSIONS.INVENTORY_TRANSFERS_ITEMS_DELETE
                            }
                          >
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => onRemove(item.id, name)}
                              disabled={submitting}
                              aria-label={`Remove ${name}`}
                              className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            >
                              <IconSVG>
                                <path d="M4 7h16M10 11v6M14 11v6" />
                                <path d="M6 7l1 13h10l1-13M9 7V4h6v3" />
                              </IconSVG>
                            </Button>
                          </Can>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
