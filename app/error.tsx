"use client";

import Link from "next/link";

import { BASICSYSTEMDATA } from "@/lib/constants/helper-constants";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorFallback error={error} reset={reset} />
  );
}

function ErrorFallback({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _error = error;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _reset = reset;
  return (
    <div
      role="alert"
      className="relative isolate flex min-h-[70vh] flex-col items-center justify-center overflow-hidden p-6 text-center"
    >
      {/* Dot grid, fading out from the centre */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 text-muted-foreground/25 [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]"
      />

      {/* Rings around the icon */}
      <div
        aria-hidden="true"
        className="relative grid size-40 place-items-center"
      >
        <span className="absolute inset-0 rounded-full border border-dashed border-destructive/25 motion-safe:animate-[spin_40s_linear_infinite]" />
        <span className="absolute inset-5 rounded-full border border-destructive/20" />
        <span className="absolute inset-10 rounded-full bg-destructive/10" />
        <svg
          viewBox="M10.3 4 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 4a2 2 0 0 0-3.4 0Z"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="relative size-9 text-destructive"
        >
          <path d="M10.3 4 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 4a2 2 0 0 0-3.4 0Z" />
          <path d="M12 9v4M12 16.5v.01" />
        </svg>
      </div>

      <h2 className="mt-6 text-2xl font-semibold tracking-tight md:text-3xl">
        Something went wrong in {BASICSYSTEMDATA.appNameCapitalize}
      </h2>
      <p className="mx-auto mt-2 max-w-xs text-sm text-muted-foreground">
        An unexpected error stopped this page from loading. Try again, or head
        back to the start.
      </p>

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-center">
        <Link
          href="/"
          className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Try Again
        </Link>
      </div>
    </div>
  );
}