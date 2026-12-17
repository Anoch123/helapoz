
import Link from "next/link";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[80vh] w-full max-w-6xl items-center justify-center p-4 md:p-8">
      <div className="flex w-full flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertCircle className="size-7" />
        </div>

        <h1 className="mt-5 text-2xl font-semibold tracking-tight">
          404 - Page Not Found
        </h1>

        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          Sorry, the page you&apos;re looking for doesn&apos;t exist, may have been
          moved, or is temporarily unavailable.
        </p>

        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
