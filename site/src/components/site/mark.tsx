import { cn } from "@/lib/utils";

export function Mark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={cn("size-7", className)}>
      <path fill="var(--signal)" d="M2 4h28l-7 10H2zM30 28H2l7-10h21z" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <Mark />
      <span className="font-semibold tracking-[-.055em]" translate="no">StateFlip</span>
    </span>
  );
}
