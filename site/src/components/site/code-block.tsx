"use client";
import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import type { HighlighterCore } from "shiki/core";
const THEME = {
  name: "stateflip", type: "dark" as const, colors: { "editor.background": "var(--surface)", "editor.foreground": "var(--fg)" }, tokenColors: [
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: "var(--syntax-comment)" } },
    { scope: ["keyword", "storage", "entity.name.tag"], settings: { foreground: "var(--syntax-keyword)" } },
    { scope: ["string", "constant"], settings: { foreground: "var(--syntax-string)" } },
    { scope: ["entity.name.function", "support.function", "variable.parameter"], settings: { foreground: "var(--syntax-function)" } },
  ]
};
// Load only TSX and the JavaScript engine; avoid the all-language bundle/WASM.
let highlighter: Promise<HighlighterCore> | undefined;
function loadHighlighter() {
  highlighter ??= Promise.all([
    import("shiki/core"),
    import("shiki/engine/javascript"),
    import("shiki/langs/tsx.mjs"),
  ]).then(([{ createHighlighterCore }, { createJavaScriptRegexEngine }, tsx]) =>
    createHighlighterCore({ themes: [THEME], langs: [tsx.default], engine: createJavaScriptRegexEngine() }),
  );
  return highlighter;
}
export function CodeBlock({ code, filename, language = "tsx", className }: { code: string; filename?: string; language?: string; className?: string }) {
  const [html, setHtml] = useState<{ code: string; html: string } | null>(null);
  const [status, setStatus] = useState("");
  useEffect(() => {
    let cancelled = false;
    async function highlight() {
      const engine = await loadHighlighter();
      const result = engine.codeToHtml(code, { lang: language === "tsx" ? "tsx" : "text", theme: "stateflip" });
      if (!cancelled) setHtml({ code, html: result });
    }
    void highlight().catch(() => { /* Plain code stays readable if highlighting fails. */ });
    return () => { cancelled = true; };
  }, [code, language]);
  async function copy() {
    try { await navigator.clipboard.writeText(code); setStatus("Copied"); }
    catch { setStatus("Select the code to copy"); }
    window.setTimeout(() => setStatus(""), 2400);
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
    {html?.code === code ? <div
      className="code-content"
      tabIndex={0}
      role="region"
      aria-label={`${filename ?? language} code`}
      translate="no"
      dangerouslySetInnerHTML={{ __html: html.html }} /> : <div
        className="code-content"
        tabIndex={0}
        role="region"
        aria-label={`${filename ?? language} code`}
        translate="no">
      <pre>
        <code>
          {code}
        </code>
      </pre>
    </div>}
  </div>;
}
