import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CATEGORY_STATUS_FILTERS } from "@/lib/constants/helper-constants";
import type { CategoryStatusFilter } from "@/lib/types/helper.type";

type CategoryFiltersProps = {
  search: string;
  status: CategoryStatusFilter;
  onSearchChange: (search: string) => void;
  onStatusChange: (status: CategoryStatusFilter) => void;
};

export function CategoryFilters({
  search,
  status,
  onSearchChange,
  onStatusChange,
}: CategoryFiltersProps) {
  return (
    <div className="flex flex-col gap-3 border-b p-4 sm:flex-row">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Search categories"
          placeholder="Search categories..."
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          className="pl-9"
        />
      </div>

      <Select
        value={status}
        onValueChange={(value) =>
          onStatusChange(value as CategoryStatusFilter)
        }
      >
        <SelectTrigger
          aria-label="Filter by status"
          className="w-full sm:w-[180px]"
        >
          <SelectValue placeholder="Filter status" />
        </SelectTrigger>
        <SelectContent>
          {CATEGORY_STATUS_FILTERS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}