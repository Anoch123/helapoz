"use client";
import { Package } from "lucide-react";

import {
  DataState,
  PageContainer,
  PageHeader,
  Panel,
  StatusBadge,
} from "@/components/widgets/layouts/page-kit";
import { cn } from "@/lib/utils";

type Product = {
  id: string;
  name: string;
  sku?: string | null;
  category?: string | null;
  price: number;
  stock: number;
  status: string;
  imageUrl?: string | null;
};

const LOW_STOCK_LIMIT = 5;

// Sample data so the view renders on its own. Replace once real data is wired in.
const SAMPLE_PRODUCTS: Product[] = [
  { id: "1", name: "Classic Tee", sku: "TEE-001", category: "Apparel", price: 2500, stock: 42, status: "ACTIVE" },
  { id: "2", name: "Canvas Tote Bag", sku: "BAG-014", category: "Accessories", price: 1800, stock: 3, status: "ACTIVE" },
  { id: "3", name: "Steel Water Bottle", sku: "BTL-120", category: "Lifestyle", price: 3200, stock: 0, status: "INACTIVE" },
  { id: "4", name: "Wireless Earbuds", sku: "AUD-310", category: "Electronics", price: 12900, stock: 18, status: "ACTIVE" },
];

const formatPrice = (value: number) =>
  `Rs. ${value.toLocaleString("en-LK", { minimumFractionDigits: 2 })}`;

const TH =
  "px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground sm:px-5";
const TD = "px-4 py-3.5 sm:px-5";

export default function ManageProducts({
  products = SAMPLE_PRODUCTS,
}: {
  products?: Product[];
}) {
  return (
    <PageContainer>
      <PageHeader
        icon={Package}
        title="Products"
        description="Everything currently in your shop."
      />

      <Panel>
        <DataState
          isLoading={false}
          isEmpty={products.length === 0}
          empty={{
            icon: Package,
            title: "No products yet",
            description: "Products you add will show up here.",
          }}
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] border-collapse text-sm">
              <thead className="border-b bg-muted/40">
                <tr>
                  <th scope="col" className={TH}>
                    Product
                  </th>
                  <th scope="col" className={cn(TH, "hidden md:table-cell")}>
                    Category
                  </th>
                  <th scope="col" className={cn(TH, "text-right")}>
                    Price
                  </th>
                  <th scope="col" className={cn(TH, "text-right")}>
                    Stock
                  </th>
                  <th scope="col" className={TH}>
                    Status
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {products.map((product) => {
                  const low = product.stock <= LOW_STOCK_LIMIT;

                  return (
                    <tr
                      key={product.id}
                      className="transition-colors hover:bg-muted/40"
                    >
                      <td className={TD}>
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground">
                            {product.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={product.imageUrl}
                                alt=""
                                className="size-full object-cover"
                              />
                            ) : (
                              <Package className="size-5" />
                            )}
                          </span>

                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {product.name}
                            </p>
                            {product.sku && (
                              <p className="truncate text-xs text-muted-foreground">
                                SKU {product.sku}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td
                        className={cn(
                          TD,
                          "hidden text-muted-foreground md:table-cell",
                        )}
                      >
                        {product.category ?? "—"}
                      </td>

                      <td className={cn(TD, "text-right tabular-nums")}>
                        {formatPrice(product.price)}
                      </td>

                      <td
                        className={cn(
                          TD,
                          "text-right tabular-nums",
                          low && "font-medium text-destructive",
                        )}
                      >
                        {product.stock}
                      </td>

                      <td className={TD}>
                        <StatusBadge status={product.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </DataState>
      </Panel>
    </PageContainer>
  );
}