export default function SystemInvoiceField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>

      <dd className="text-right text-sm font-medium">{children}</dd>
    </div>
  );
}