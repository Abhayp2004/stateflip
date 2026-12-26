"use client";
import { memo, useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

// These examples only use a small subset of TSX. Render the tokens with
// the page so no grammar download or client-side parsing pass is needed.
const Example = memo(function Example({ code, language }: { code: string; language: string }) {
  if (language !== "tsx") return <code>{code}</code>;
  const tokens = code.split(/("(?:[^"\\]|\\.)*"|\b(?:import|from|export|function|const|if|return|type)\b|<\/?\w+|\b\w+(?=\())/g);
  return <code>{tokens.map((token, index) => {
    if (index % 2 === 0) return token;
    const kind = token.startsWith('"') ? "string" :
      tokens[index + 1].startsWith("(") ? "function" : "keyword";
    return <span key={index} style={{ color: `var(--syntax-${kind})` }}>{token}</span>;
  })}</code>;
});

export function CodeBlock({ code, filename, language = "tsx", className }: { code: string; filename?: string; language?: string; className?: string }) {
  const [status, setStatus] = useState("");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  async function copy() {
    try { await navigator.clipboard.writeText(code); setStatus("Copied"); }
    catch { setStatus("Select the code to copy"); }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus(""), 2400);
  }
  return <div className={cn("code-block", className)}>
    <div className="code-block-header">
      <span translate="no">
        {filename ?? language}
      </span>
      <button onClick={copy} aria-label={status === "Copied" ? "Copied" : "Copy code"}>
        {status === "Copied" ? <Check size={14} /> : <Copy size={14} />}
        <span>
          {status === "Copied" ? "Copied" : "Copy"}
        </span>
      </button>
      <span role="status" className="sr-only">
        {status}
      </span>
    </div>
    <div className="code-content" tabIndex={0} role="region"
      aria-label={`${filename ?? language} code`} translate="no">
      <pre><Example code={code} language={language} /></pre>
    </div>
  </div>;
}
