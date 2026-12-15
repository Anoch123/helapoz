
export function InventoryLocationStatus({
  status,
}: {
  status: string;
}) {
  const tone =
    status === "ACTIVE" || status === "PAID"
      ? "bg-green-500/10 text-green-700 dark:text-green-400"
      : status === "ARCHIVED"
        ? "bg-muted text-muted-foreground"
        : status === "FAILED" ||
            status === "CANCELLED" ||
            status === "REJECTED"
          ? "bg-red-500/10 text-red-700 dark:text-red-400"
          : "bg-amber-500/10 text-amber-700 dark:text-amber-400";

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium capitalize ${tone}`}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {status.replaceAll("_", " ").toLowerCase()}
    </span>
  );
}

export function InventoryLocationPill({
  children,
  tone = "muted",
}: {
  children: React.ReactNode;
  tone?: "muted" | "primary" | "blue";
}) {
  const styles = {
    muted: "bg-muted text-muted-foreground",
    primary: "bg-primary/10 text-primary",
    blue: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  }[tone];

  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${styles}`}
    >
      {children}
    </span>
  );
}
