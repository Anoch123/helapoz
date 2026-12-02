import { CategoryActions } from "@/components/widgets/catalogue/categories/category-actions";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/widgets/layouts/page-kit";
import type { CategoryViewProps } from "@/lib/types/helper.type";

/** Tablet and desktop layout. */
export function CategoryTable({
  categories,
  getParentLabel,
  ...handlers
}: CategoryViewProps) {
  return (
    <div className="hidden md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Category</TableHead>
            <TableHead>Parent Category</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="pr-4 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {categories.map((category) => (
            <TableRow key={category.id}>
              <TableCell className="pl-4">
                <p className="font-medium">{category.name}</p>
                {category.description && (
                  <p className="mt-1 max-w-xs truncate text-xs text-muted-foreground">
                    {category.description}
                  </p>
                )}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {getParentLabel(category)}
              </TableCell>
              <TableCell>
                <StatusBadge status={category.status} />
              </TableCell>
              <TableCell className="pr-4">
                <CategoryActions category={category} {...handlers} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}