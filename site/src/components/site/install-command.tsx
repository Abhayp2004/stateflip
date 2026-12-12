"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
export function InstallCommand({ className }: { className?: string }) {
  const [status, setStatus] = useState("");
  async function copy() {
    try { await navigator.clipboard.writeText("npm i -D stateflip"); setStatus("Copied"); }
    catch { setStatus("Select the command to copy"); }
    window.setTimeout(() => setStatus(""), 2400);
  }
  return <div className={cn("install-command", className)}>

    <span className="command-dollar" aria-hidden="true">$</span>
    <code translate="no">npm i -D stateflip</code>

    <button onClick={copy} type="button" aria-label="Copy install command">
      {status === "Copied" ? <Check size={16} /> : <Copy size={16} />}
    </button>

    <span className="sr-only" role="status">
      {status}
    </span>

  </div>;
}
