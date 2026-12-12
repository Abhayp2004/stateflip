"use client";

import { motion, useMotionTemplate, useMotionValue } from "motion/react";
import type { ComponentPropsWithoutRef, PointerEvent } from "react";

// A single warm edge light inspired by Aceternity UI's Glowing Effect.
// Scope tracking to the panel so the rest of the page does no pointer work.
export function GlowFrame({ children, ...props }: ComponentPropsWithoutRef<"div">) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const background = useMotionTemplate`radial-gradient(210px circle at ${x}px ${y}px, var(--signal-ink), transparent)`;

  function track(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch" || !window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    x.set(event.clientX - rect.left);
    y.set(event.clientY - rect.top);
  }

  return (
    <div {...props} onPointerMove={track}>
      <motion.span aria-hidden="true" className="frame-light" style={{ background }} />
      {children}
    </div>
  );
}
