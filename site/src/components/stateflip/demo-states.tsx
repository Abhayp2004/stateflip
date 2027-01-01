"use client";

import { RefreshCw } from "lucide-react";
import { StateGlyph } from "./state-glyph";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-2.5" aria-busy="true" aria-label="Loading…">

      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">

          <div className="size-8 shrink-0 rounded-full bg-muted" />

          <div className="min-w-0 flex-1 space-y-1.5">

            <div

              className="h-2.5 rounded-sm bg-muted"

              style={{ width: `${72 - i * 8}%` }}
            />

            <div

              className="h-2 rounded-sm bg-muted/70"

              style={{ width: `${48 - i * 4}%` }}
            />

          </div>

        </div>
      ))}

    </div>
  );
}

export function EmptyState({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <div className="demo-message flex flex-col items-start gap-2 py-4">

      <StateGlyph state="empty" className="size-8 text-muted-foreground" />

      <p className="text-[13px] font-medium">
        {title}
      </p>

      <p className="max-w-[32ch] text-[12px] leading-5 text-muted-foreground">

        {body}

      </p>

    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="demo-message flex flex-col items-start gap-2 py-4">

      <StateGlyph state="error" className="size-8 text-destructive" />

      <p className="text-[13px] font-medium">Couldn’t load this view</p>

      <p className="max-w-[36ch] text-[12px] leading-5 text-muted-foreground">
        {message}. Retry, or inspect the request in the overlay.
      </p>

      {onRetry ? (
        <button

          type="button"

          onClick={onRetry}

          className="mt-1 inline-flex h-11 items-center gap-1.5 rounded-md border border-border px-2.5 text-[12px] hover:bg-muted"
        >
          <RefreshCw className="size-3" strokeWidth={1.75} />
          Retry
        </button>
      ) : null}

    </div>
  );
}

export function PartialBanner({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 rounded-md bg-warn/15 px-2.5 py-1.5 text-[11px] leading-4 text-foreground">

      {children}

    </p>
  );
}

export function DemoShell({
  title,
  meta,
  children,
  className,
  heading: Heading = "h3",
}: {
  title: string;
  meta?: string;
  children: ReactNode;
  className?: string;
  heading?: "h2" | "h3";
}) {
  return (
    <section
      className={cn(
        "demo-shell",
        className,
      )}
    >

      <header className="mb-3 flex items-baseline justify-between gap-3">

        <Heading className="text-[13px] font-medium tracking-tight">
          {title}
        </Heading>

        {meta ? (
          <span className="font-mono text-[10px] text-muted-foreground tabular-nums">

            {meta}

          </span>
        ) : null}

      </header>

      {children}

    </section>
  );
}
