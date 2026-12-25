"use client";

import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { UIState } from "@/lib/stateflip/types";

function StateLayer({ children }: { children: ReactNode }) {
  const present = useIsPresent();

  return (
    <motion.div
      className="col-start-1 row-start-1 min-w-0"
      inert={!present}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }} // --ease-out
    >
      {children}
    </motion.div>
  );
}

export function FlipSurface({
  state,
  children,
  className,
}: {
  state: UIState | string;
  children: ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();

  return (
    <div className={cn("grid", className)}>
      {reduce ? <div key={state} className="min-w-0">{children}</div> : (
        <AnimatePresence initial={false}>
          <StateLayer key={state}>{children}</StateLayer>
        </AnimatePresence>
      )}
    </div>
  );
}
