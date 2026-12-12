import { cn } from "@/lib/utils";

export function Mark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-4 grid-rows-2 gap-px overflow-hidden",
        className,
      )}
    >
      <span className="bg-foreground" />
      <span className="bg-primary" />
    </span>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <Mark />
      <span className="font-medium tracking-tight" translate="no">
        stateflip
      </span>
    </span>
  );
}
