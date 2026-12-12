"use client";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTheme } from "next-themes";

/** Keep the working inspector isolated while sharing the site's token stylesheet. */
export function ShadowPortal({ children }: { children: ReactNode }) {
  const [root, setRoot] = useState<ShadowRoot | null>(null);
  const { resolvedTheme } = useTheme();
  const mount = useCallback((host: HTMLDivElement | null) => {
    if (host) setRoot(host.shadowRoot ?? host.attachShadow({ mode: "open" }));
  }, []);
  useEffect(() => {
    if (!root) return;
    const styles = document.createElement("div");
    styles.setAttribute("aria-hidden", "true");
    root.prepend(styles);
    function sync() {
      styles.replaceChildren(...Array.from(document.head.querySelectorAll('style, link[rel="stylesheet"]')).map(node => node.cloneNode(true)));
    }
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => { observer.disconnect(); styles.remove(); };
  }, [root]);
  return <div ref={mount} data-stateflip-host="" style={{ display: "contents" }}>
    {root && createPortal(<div className={resolvedTheme === "light" ? "light" : "dark"}>
      {children}
    </div>, root)}
  </div>;
}
