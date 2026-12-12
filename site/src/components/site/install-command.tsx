"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

const command = "npm i -D stateflip";

export function InstallCommand({ className }: { className?: string }) {
  const [status, setStatus] = useState("");
  const timeout = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timeout.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setStatus("Copied");
    } catch {
      setStatus("Select the command to copy");
    }
    window.clearTimeout(timeout.current);
    timeout.current = window.setTimeout(() => setStatus(""), 2400);
  }

  return (
    <div className={cn("install-command", className)}>
      <span className="command-dollar" aria-hidden="true">$</span>
      <code translate="no">{command}</code>
      <button onClick={copy} type="button" aria-label="Copy install command">
        {status === "Copied" ? <Check size={16} /> : <Copy size={16} />}
      </button>
      <span role="status">{status}</span>
    </div>
  );
}
