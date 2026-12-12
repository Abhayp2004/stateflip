"use client";

import { ThemeProvider } from "next-themes";
import { useEffect, type ReactNode } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.body.dataset.hydrated = "1";
  }, []);
  return (
    <ThemeProvider

      attribute="class"

      defaultTheme="dark"

      enableSystem={false}

      disableTransitionOnChange
    >

      <TooltipProvider delayDuration={400}>

        {children}

      </TooltipProvider>

    </ThemeProvider>
  );
}
