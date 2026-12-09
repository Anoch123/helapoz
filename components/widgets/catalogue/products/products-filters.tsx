
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { CatalogueProductsStatus } from "@/lib/types/helper.type";

type ProductStatusFilter = CatalogueProductsStatus | "ALL";

type ProductsFiltersProps = {
  search: string;
  status: ProductStatusFilter;
  onSearchChange: (search: string) => void;
  onStatusChange: (status: ProductStatusFilter) => void;
};

export function ProductsFilters({
  search,
  status,
  onSearchChange,
  onStatusChange,
}: ProductsFiltersProps) {
  return (
    <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:flex-wrap">
      <div className="relative min-w-0 flex-1">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

        <Input
          aria-label="Search products"
          placeholder="Search products..."
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          className="pl-9"
        />
      </div>

      <Select
        value={status}
        onValueChange={(value) =>
          onStatusChange(value as ProductStatusFilter)
        }
      >
        <SelectTrigger
          aria-label="Filter products by status"
          className="w-full sm:w-[180px]"
        >
          <SelectValue placeholder="Filter status" />
        </SelectTrigger>

        <SelectContent>
          <SelectItem value="ALL">All Statuses</SelectItem>
          <SelectItem value="ACTIVE">Active</SelectItem>
          <SelectItem value="ARCHIVED">Archived</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
