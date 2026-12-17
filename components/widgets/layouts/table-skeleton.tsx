import { PageContainer } from "./page-kit";

type TableSkeletonProps = {
  rows?: number;
  columns?: number;
  showToolbar?: boolean;
  showPagination?: boolean;
};

// Varied widths so the rows read like real data, not solid stripes.
const cellWidths = ["w-3/4", "w-1/2", "w-2/3", "w-2/5"];

const bar = "animate-pulse rounded bg-muted";

// Table only: use inside a page that already shows its own header.
export function TableSkeleton({
  rows = 8,
  columns = 5,
}: TableSkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Loading table"
      className="overflow-hidden"
    >
      
      <div className="overflow-x-auto">
        <table className="w-full table-fixed" style={{ minWidth: columns * 128 }}>

          <tbody className="divide-y">
            {Array.from({ length: rows }, (_, row) => (
              <tr key={row}>
                {Array.from({ length: columns }, (_, column) => (
                  <td key={column} className="h-14 px-4">
                    <div
                      className={`h-4 ${cellWidths[(row + column) % cellWidths.length]} ${bar}`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Full page (header + table): use in loading.tsx.
export function TablePageSkeleton(props: TableSkeletonProps) {
  return (
    <PageContainer>
      <div className="space-y-6">
        <div className="space-y-3">
          <div className={`h-5 w-40 ${bar}`} />
          <div className={`h-9 w-64 max-w-full ${bar}`} />
        </div>

        <TableSkeleton {...props} />
      </div>
    </PageContainer>
  );
}