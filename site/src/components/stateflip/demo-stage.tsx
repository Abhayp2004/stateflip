"use client";

import type { ReactNode } from "react";
import { useStateFlip } from "@/lib/stateflip/store";
import { cn } from "@/lib/utils";

export function DemoStage({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const { globals } = useStateFlip();

  return (
    <div

      dir={globals.rtl ? "rtl" : "ltr"}

      className={cn(className)}

      style={{ fontSize: `${globals.fontScale}%` }}
    >

      {children}

    </div>
  );
}
