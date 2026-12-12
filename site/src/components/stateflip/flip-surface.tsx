"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { UIState } from "@/lib/stateflip/types";

const FLIP = {
  type: "spring" as const,
  duration: 0.28,
  bounce: 0,
};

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
    <div className={cn("relative [perspective:920px]", className)}>

      <AnimatePresence mode="wait" initial={false}>

        <motion.div

          key={state}

          initial={
            reduce
              ? { opacity: 0 }
              : { y: 8, opacity: 0 }
          }

          animate={{ y: 0, opacity: 1 }}

          exit={
            reduce
              ? { opacity: 0 }
              : { y: -6, opacity: 0 }
          }

          transition={
            reduce
              ? { duration: 0.12, ease: [0.16, 1, 0.3, 1] }
              : FLIP
          }

          style={{ transformOrigin: "center top", backfaceVisibility: "hidden" }}
        >

          {children}

        </motion.div>

      </AnimatePresence>

    </div>
  );
}
