"use client";
import type { ComponentProps } from "react";
import { Switch as SwitchPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";
export function Switch({ className, size = "default", ...props }: ComponentProps<typeof SwitchPrimitive.Root> & { size?: "sm" | "default" }) {
  return <SwitchPrimitive.Root
    data-slot="switch"
    data-size={size}
    className={cn("state-switch", className)}
    {...props}>
    <SwitchPrimitive.Thumb className="state-switch-thumb" />
  </SwitchPrimitive.Root>;
}
