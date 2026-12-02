
import { BrandActions } from "@/components/widgets/catalogue/brands/brand-actions";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { StatusBadge } from "@/components/widgets/layouts/page-kit";

import type { BrandViewProps } from "@/lib/types/helper.type";

/** Tablet and desktop layout. */
export function BrandTable({
  brands,
  ...handlers
}: BrandViewProps) {
  return (
    <div className="hidden md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Brand</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="pr-4 text-right">
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {brands.map((brand) => (
            <TableRow key={brand.id}>
              <TableCell className="pl-4">
                <p className="font-medium">{brand.name}</p>

                {brand.description && (
                  <p className="mt-1 max-w-xs truncate text-xs text-muted-foreground">
                    {brand.description}
                  </p>
                )}
              </TableCell>

              <TableCell>
                <StatusBadge status={brand.status} />
              </TableCell>

              <TableCell className="pr-4">
                <BrandActions brand={brand} {...handlers} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
