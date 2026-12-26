"use client";

import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Copy, RotateCcw, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStateFlip } from "@/lib/stateflip/store";
import {
  FONT_SCALES,
  NETWORK_MODES,
  UI_STATES,
  type FontScale,
  type NetworkMode,
  type UIState,
} from "@/lib/stateflip/types";
import { Mark } from "@/components/site/mark";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { ScenarioControls } from "./scenario-controls";
import { SegmentedControl } from "@/components/interior/segmented-control";
import { FloatingPanel } from "@/components/klyv/floating-panel";

const STATE_HINT: Record<UIState, string> = {
  natural: "App data",
  loading: "Skeleton",
  empty: "No rows",
  error: "Failed",
  success: "Happy path",
  partial: "Some missing",
};

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center border border-border bg-background px-1 font-mono text-[10px] font-medium text-foreground">

      {children}

    </kbd>
  );
}

function OverlayBody() {
  const flip = useStateFlip();
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  useLayoutEffect(() => {
    const found: string[] = [];
    document.querySelectorAll("[data-stateflip]").forEach((el) => {
      const id = el.getAttribute("data-stateflip");
      if (!id) return;
      found.push(id);
      flip.register({ id, label: id });
    });
    return () => found.forEach((id) => flip.unregister(id));
    // register/unregister are stable; flip object is not
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flip.register, flip.unregister]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return flip.components;
    return flip.components.filter((c) => c.id.toLowerCase().includes(q));
  }, [flip.components, query]);

  const selected =
    flip.components.find((c) => c.id === flip.selectedId) ??
    flip.components[0] ??
    null;
  const selectedState = selected
    ? (flip.forced[selected.id] ?? "natural")
    : "natural";

  async function onCopy() {
    try { await flip.copyShareLink(); setCopied(true); setCopyError(false); }
    catch { setCopyError(true); }
    window.setTimeout(() => setCopied(false), 1400);
  }

  const stateValue =
    flip.selectedId === "*" ? flip.pageForced : selectedState;

  return (
    <div className="overlay-body">

      <div className="px-3 pt-3">

        <label className="relative block">

          <Search

            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"

            strokeWidth={1.75}

            aria-hidden
          />

          <Input

            value={query}

            onChange={(e) => setQuery(e.target.value)}

            placeholder="Find a component…"

            aria-label="Search components"

            className="h-8 rounded-none bg-background pl-8 font-mono text-[12px] md:text-[12px]"

            autoComplete="off"

            spellCheck={false}
          />

        </label>

      </div>


      <div className="px-3 pt-3">

        <div className="mb-1.5 flex items-center justify-between">

          <p className="font-mono text-[10px] text-muted-foreground">Page</p>

          <button

            type="button"

            onClick={flip.reset}

            className="inline-flex size-11 items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground"

            aria-label="Reset forced states"

            title="Reset"
          >

            <RotateCcw className="size-3.5" strokeWidth={1.75} />

          </button>

        </div>

        <button

          type="button"

          onClick={() => flip.setSelectedId("*")}

          className={cn(
            "flex h-9 w-full items-center justify-between px-2 text-left text-[12px]",
            flip.selectedId === "*"
              ? "bg-muted text-foreground"
              : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
          )}
        >

          <span className="font-medium">Whole page</span>

          <span className="font-mono text-[10px]">
            {flip.pageForced}
          </span>

        </button>

      </div>


      <Separator className="mt-2" />




        <ul className="px-1.5 py-1.5" aria-label="Registered components">

          {filtered.length === 0 ? (
            <li className="px-2 py-6 text-center font-mono text-[11px] text-muted-foreground">

              {query.trim()
                ? "No components match."
                : "Waiting for components…"}

            </li>
          ) : (
            filtered.map((c) => {
              const state = flip.resolve(c.id);
              const on = flip.selectedId === c.id;
              return (
                <li key={c.id}>

                  <button

                    type="button"

                    onClick={() => flip.setSelectedId(c.id)}

                    className={cn(
                      "flex h-9 w-full items-center justify-between px-2 text-left",
                      on
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                    )}
                  >

                    <span className="font-mono text-[12px]" translate="no">

                      {c.label}

                    </span>

                    <span
                      className={cn(
                        "font-mono text-[10px]",
                        state === "error" && "text-destructive",
                        state === "success" && "text-foreground",
                        state === "partial" && "text-warn",
                      )}
                    >

                      {state}

                    </span>

                  </button>

                </li>
              );
            })
          )}

        </ul>




      <Separator />


      <div className="space-y-3 px-3 py-3">

        <div>

          <div className="mb-1.5 flex items-baseline justify-between">

            <p className="font-mono text-[10px] text-muted-foreground">

              {flip.selectedId === "*"
                ? "Page state"
                : selected
                  ? selected.label
                  : "State"}

            </p>

            <p className="font-mono text-[10px] text-muted-foreground">

              {STATE_HINT[stateValue]}

            </p>

          </div>

          <SegmentedControl

            label="Forced UI state"

            value={stateValue}

            onValueChange={(state) => {
              const next = state as UIState;
              if (flip.selectedId === "*") flip.setPageForced(next);
              else if (selected) flip.setForced(selected.id, next);
            }}

            options={UI_STATES.map((s) => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }))}
          />

        </div>


        <div className="space-y-2">

          <p className="font-mono text-[10px] text-muted-foreground">Global</p>

          <label className="flex min-h-9 items-center justify-between gap-3">

            <span className="text-[12px]">Right to left</span>

            <Switch

              checked={flip.globals.rtl}

              onCheckedChange={(rtl) => flip.setGlobals({ rtl })}

              aria-label="Right to left"
            />

          </label>

          <label className="flex min-h-9 items-center justify-between gap-3">

            <span className="text-[12px]">Long text</span>

            <Switch

              checked={flip.globals.longText}

              onCheckedChange={(longText) => flip.setGlobals({ longText })}

              aria-label="Long text"
            />

          </label>

          <div className="space-y-1.5">

            <span className="text-[12px]">Font scale</span>

            <SegmentedControl

              label="Font scale"

              value={`${flip.globals.fontScale}`}

              onValueChange={(v) =>
                flip.setGlobals({ fontScale: Number(v) as FontScale })
              }

              options={FONT_SCALES.map((s) => ({
                value: `${s}`,
                label: `${s}%`,
              }))}
            />

          </div>

          <div className="space-y-1.5">

            <span className="text-[12px]">Fetch</span>

            <SegmentedControl

              label="Fetch behavior"

              value={flip.globals.network}

              onValueChange={(network) =>
                flip.setGlobals({ network: network as NetworkMode })
              }

              options={NETWORK_MODES.map((s) => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }))}
            />

          </div>

        </div>

      </div>


      <ScenarioControls />
      <a className="workflow-link" href="/docs#workflows">Accessibility, coverage &amp; test exports →</a>
      <p className="overlay-status" role="status" aria-live="polite" aria-atomic="true">
        {copyError ? "Clipboard unavailable. Copy the URL from your address bar." : copied ? "Share link copied." : `${flip.selectedId === "*" ? "Whole page" : selected?.label ?? "View"}: ${stateValue} · ${flip.globals.fontScale}%${flip.globals.rtl ? " · RTL" : ""}${flip.globals.longText ? " · Long text" : ""} · Fetch ${flip.globals.network}`}
      </p>

      <footer className="mt-auto flex items-center justify-between gap-2 border-t border-border px-3 py-2">

        <button

          type="button"

          onClick={onCopy}

          className="inline-flex h-8 items-center gap-1.5 px-2 font-mono text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground"
        >

          {copied ? (
            <Check className="size-3.5" strokeWidth={1.75} />
          ) : (
            <Copy className="size-3.5" strokeWidth={1.75} />
          )}

          {copied ? "Copied" : "Copy Share Link"}

        </button>

        <p className="flex items-center gap-1 font-mono text-[10px] text-muted-foreground">

          <Kbd>Ctrl</Kbd>

          <Kbd>Shift</Kbd>

          <Kbd>U</Kbd>

        </p>

      </footer>

    </div>
  );
}

function OverlayPill() {
  const flip = useStateFlip();
  const forcedCount =
    Object.values(flip.forced).filter((s) => s !== "natural").length +
    (flip.pageForced !== "natural" ? 1 : 0);
  const selected = flip.selectedId
    ? flip.selectedId === "*"
      ? `*:${flip.pageForced}`
      : `${flip.selectedId}:${flip.resolve(flip.selectedId)}`
    : "idle";

  return (
    <button

      type="button"

      onClick={() => {
        flip.setCollapsed(false);
        flip.setOverlayOpen(true);
      }}

      className="overlay-pill flex h-11 items-center gap-2 border border-border bg-popover px-3 hover:bg-muted"

      aria-label={`Open StateFlip overlay: ${selected}${forcedCount ? `, ${forcedCount} forced` : ""}`}
    >

      <Mark className="size-4" />

      <span className="font-mono text-[11px]" translate="no">
        StateFlip
      </span>

      <span className="h-3 w-px bg-border" aria-hidden />

      <span className="max-w-[140px] truncate font-mono text-[11px] text-muted-foreground">

        {selected}

      </span>

      {forcedCount > 0 ? (
        <span className="bg-primary px-1.5 py-0.5 font-mono text-[10px] text-primary-foreground tabular-nums">

          {forcedCount}

        </span>
      ) : null}

    </button>
  );
}

export function OverlayPanel({
  placement = "floating",
  launcherAfterId,
  className,
}: {
  placement?: "floating" | "embedded";
  launcherAfterId?: string;
  className?: string;
}) {
  const flip = useStateFlip();
  const reduce = useReducedMotion();

  // On small screens the launcher has a dedicated place in the document.
  // On desktop keep the floating button clear of the footer links and artwork.
  const [showLauncher, setShowLauncher] = useState(!launcherAfterId);
  useEffect(() => {
    const intro = launcherAfterId ? document.getElementById(launcherAfterId) : null;
    const footer = document.querySelector(".site-footer");
    const inline = window.matchMedia("(max-width: 767px)");
    let introVisible = Boolean(intro);
    let footerVisible = false;
    const sync = () => setShowLauncher(inline.matches || (!introVisible && !footerVisible));
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === intro) introVisible = entry.isIntersecting;
        if (entry.target === footer) footerVisible = entry.isIntersecting;
      }
      sync();
    });
    if (intro) observer.observe(intro);
    if (footer) observer.observe(footer);
    sync();
    inline.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      inline.removeEventListener("change", sync);
    };
  }, [launcherAfterId]);

  if (placement === "embedded") {
    return (
      <div

        role="dialog"

        aria-label="StateFlip overlay"

        aria-modal="false"

        className={cn(
          "overlay-panel flex h-full flex-col overflow-hidden border border-border bg-popover text-popover-foreground",
          className,
        )}
      >

        <div className="flex h-10 shrink-0 items-center gap-2 border-b border-border px-3">

          <Mark className="size-4" />

          <span className="font-mono text-[12px] tracking-tight" translate="no">
            StateFlip
          </span>

        </div>

        <OverlayBody />

      </div>
    );
  }

  const open = flip.overlayOpen && !flip.collapsed;
  const showPill = showLauncher && !open;

  return (
    <>
      <FloatingPanel

        open={open}

        onClose={() => {
          flip.setCollapsed(true);
          flip.setOverlayOpen(false);
        }}

        title="StateFlip"

        width={380}

        minimized={false}

        onMinimizedChange={(minimized) => {
          if (minimized) {
            flip.setCollapsed(true);
            flip.setOverlayOpen(false);
          }
        }}

        className={className}
      >

        <OverlayBody />

      </FloatingPanel>
      <div className="overlay-launcher-status">

        <AnimatePresence initial={false}>

          {showPill ? (
            <motion.div

              key="pill"

              className="pointer-events-auto"

              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}

              animate={{ opacity: 1, y: 0 }}

              exit={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}

              transition={{ duration: reduce ? 0 : 0.16, ease: [0.23, 1, 0.32, 1] }}
            >

              <OverlayPill />

            </motion.div>
          ) : null}

        </AnimatePresence>

      </div>
    </>
  );
}

export function OverlayLauncher() {
  const flip = useStateFlip();
  return (
    <button

      type="button"

      onClick={flip.toggleOverlay}

      className="inline-flex h-9 items-center gap-2 border border-border bg-elevated px-3 font-mono text-[12px] hover:bg-muted"
    >
      Open Overlay
    </button>
  );
}
