import { PageContainer } from "./page-kit";

type PageSkeletonProps = {
  showHeader?: boolean;
  showDescription?: boolean;
  rows?: number;
};

export function PageSkeleton({
  showHeader = true,
  showDescription = false,
  rows = 4,
}: PageSkeletonProps) {
  return (
    <PageContainer>
      <div className="space-y-6">
        {/* Header */}
        {showHeader && (
          <div className="space-y-3">
            <div className="h-5 w-40 animate-pulse rounded bg-muted" />
            <div className="h-9 w-64 max-w-full animate-pulse rounded-md bg-muted" />

            {showDescription && (
              <div className="h-4 w-80 max-w-full animate-pulse rounded bg-muted" />
            )}
          </div>
        )}

        {/* Content */}
        <div className="space-y-4">
          {Array.from({ length: rows }).map((_, index) => (
            <div
              key={index}
              className="h-16 w-full animate-pulse rounded-md bg-muted"
            />
          ))}
        </div>
      </div>
    </PageContainer>
  );
}
