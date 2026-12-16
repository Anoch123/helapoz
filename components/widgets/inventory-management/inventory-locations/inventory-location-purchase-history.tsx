
"use client";

import type { InventoryLocationPurchase } from "@/lib/types/helper.type";

interface InventoryLocationPurchaseHistoryProps {
  purchases: InventoryLocationPurchase[];
}

function formatPrice(
  amount: number | string | null | undefined,
  currency: string
) {
  const numericAmount = Number(amount ?? 0);

  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numericAmount);
}

function formatDate(value: string | null | undefined) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-LK", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

function getStatusClasses(status: string) {
  switch (status.toUpperCase()) {
    case "ACTIVE":
    case "PAID":
    case "COMPLETED":
      return "bg-green-100 text-green-700";

    case "PENDING":
    case "UNPAID":
      return "bg-yellow-100 text-yellow-700";

    case "CANCELLED":
    case "FAILED":
      return "bg-red-100 text-red-700";

    default:
      return "bg-muted text-muted-foreground";
  }
}

export function InventoryLocationPurchaseHistory({
  purchases,
}: InventoryLocationPurchaseHistoryProps) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Purchase History</h2>
        <p className="text-sm text-muted-foreground">
          View your additional inventory-location purchases and related
          billing information.
        </p>
      </div>

      {purchases.length === 0 ? (
        <div className="rounded-xl border border-dashed px-6 py-10 text-center">
          <p className="text-sm font-medium">No purchase history</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Additional inventory-location purchases will appear here.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-sm">
              <thead className="bg-muted/50">
                <tr className="border-b text-left">
                  <th className="px-4 py-3 font-medium">Location</th>
                  <th className="px-4 py-3 font-medium">Purchase Date</th>
                  <th className="px-4 py-3 font-medium">One-time Price</th>
                  <th className="px-4 py-3 font-medium">Monthly Price</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Invoice</th>
                </tr>
              </thead>

              <tbody>
                {purchases.map((purchase) => {
                  const status = String(purchase.status ?? "UNKNOWN");
                  const invoiceNumber =
                    purchase.invoice?.invoice_number ?? "—";

                  return (
                    <tr
                      key={purchase.id}
                      className="border-b last:border-0"
                    >
                      <td className="px-4 py-3">
                        <div className="font-medium">
                          {purchase.name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {purchase.locationCode}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-muted-foreground">
                        {formatDate(purchase.createdAt)}
                      </td>

                      <td className="px-4 py-3">
                        {formatPrice(
                          purchase.oneTimePrice,
                          purchase.currency
                        )}
                      </td>

                      <td className="px-4 py-3">
                        {formatPrice(
                          purchase.monthlyPrice,
                          purchase.currency
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getStatusClasses(
                            status
                          )}`}
                        >
                          {status.replaceAll("_", " ")}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <span className="font-medium">
                          {invoiceNumber}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
