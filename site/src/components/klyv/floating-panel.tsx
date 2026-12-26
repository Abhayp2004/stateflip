"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { ShadowPortal } from "@/components/stateflip/shadow-portal";
import { GripHorizontal, Minus, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FloatingPanelPosition {
  x: number;
  y: number;
}

export interface FloatingPanelProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children?: ReactNode;
  defaultPosition?: FloatingPanelPosition;
  onPositionChange?: (position: FloatingPanelPosition) => void;
  minimized?: boolean;
  defaultMinimized?: boolean;
  onMinimizedChange?: (minimized: boolean) => void;
  width?: number;
  autoFocus?: boolean;
  className?: string;
}

const MARGIN = 8;
const STORAGE_KEY = "stateflip:overlay-pos";

function loadPosition(): FloatingPanelPosition | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as FloatingPanelPosition;
    if (typeof parsed.x === "number" && typeof parsed.y === "number") {
      return parsed;
    }
  } catch {
    /* ignore */
  }
  return null;
}

function savePosition(position: FloatingPanelPosition) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(position));
  } catch {
    /* ignore */
  }
}

/**
 * Klyv-UI floating panel, with imports rewritten for this repo.
 * Non-modal inspector: no scrim, no focus trap, page stays usable.
 */
export function FloatingPanel({
  open,
  onClose,
  title,
  children,
  defaultPosition,
  onPositionChange,
  minimized: controlledMinimized,
  defaultMinimized = false,
  onMinimizedChange,
  width = 380,
  autoFocus = true,
  className,
}: FloatingPanelProps) {
  const [position, setPosition] = useState<FloatingPanelPosition | null>(
    defaultPosition ?? null,
  );
  const [uncontrolledMinimized, setUncontrolledMinimized] =
    useState(defaultMinimized);
  const minimized = controlledMinimized ?? uncontrolledMinimized;
  const panelRef = useRef<HTMLDivElement>(null);
  const panelObserver = useRef<ResizeObserver | null>(null);
  const drag = useRef<{
    dx: number;
    dy: number;
    pointer: number;
    moved: boolean;
  } | null>(null);
  const titleId = useId();
  const bodyId = useId();
  const hintId = useId();
  const mounted = useSyncExternalStore(
    () => () => { },
    () => true,
    () => false,
  );

  const clamp = useCallback(
    (next: FloatingPanelPosition): FloatingPanelPosition => {
      const panel = panelRef.current;
      const viewport = window.visualViewport;
      const left = viewport?.offsetLeft ?? 0;
      const top = viewport?.offsetTop ?? 0;
      const w = panel?.offsetWidth ?? width;
      const h = panel?.offsetHeight ?? 48;
      return {
        x: Math.round(
          Math.min(
            Math.max(left + MARGIN, next.x),
            Math.max(MARGIN, left + (viewport?.width ?? window.innerWidth) - w - MARGIN),
          ),
        ),
        y: Math.round(
          Math.min(
            Math.max(top + MARGIN, next.y),
            Math.max(MARGIN, top + (viewport?.height ?? window.innerHeight) - h - MARGIN),
          ),
        ),
      };
    },
    [width],
  );

  // Re-clamp after shadow styles load or the instrument's contents resize.
  const bindPanel = useCallback((node: HTMLDivElement | null) => {
    panelRef.current = node;
    panelObserver.current?.disconnect();
    if (!node) return;
    panelObserver.current = new ResizeObserver(() => {
      setPosition(current => {
        const next = clamp(current ?? loadPosition() ?? {
          x: window.innerWidth - width - 24,
          y: 168,
        });
        return current?.x === next.x && current?.y === next.y ? current : next;
      });
    });
    panelObserver.current.observe(node);
    if (autoFocus) queueMicrotask(() => { if (node.isConnected) node.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true }); });
  }, [clamp, width, autoFocus]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    let panel = panelRef.current;
    const timer = window.setTimeout(() => {
      panel = panelRef.current;
      setPosition((current) => {
        const stored = current ?? loadPosition();
        const fallback = {
          x: window.innerWidth - width - 24,
          y: 168,
        };
        return clamp(stored ?? fallback);
      });
      if (autoFocus) panelRef.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
    }, 0);
    return () => {
      window.clearTimeout(timer);
      if (
        panel?.contains(panel.getRootNode() instanceof ShadowRoot ? (panel.getRootNode() as ShadowRoot).activeElement : document.activeElement) ||
        document.activeElement === document.body
      ) {
        previous?.focus?.();
      }
    };
  }, [open, autoFocus, clamp, width]);

  useEffect(() => {
    if (!open) return;
    const viewport = window.visualViewport;
    const onResize = () => {
      const node = panelRef.current;
      if (!node) return;
      if (viewport) {
        node.style.setProperty("--available-height", viewport.height + "px");
        node.style.setProperty("--available-width", viewport.width + "px");
      }
      setPosition(current => current ? clamp(current) : current);
    };
    onResize();
    window.addEventListener("resize", onResize);
    viewport?.addEventListener("resize", onResize);
    viewport?.addEventListener("scroll", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      viewport?.removeEventListener("resize", onResize);
      viewport?.removeEventListener("scroll", onResize);
    };
  }, [open, clamp]);

  const setMinimized = (next: boolean) => {
    if (controlledMinimized === undefined) setUncontrolledMinimized(next);
    onMinimizedChange?.(next);
  };

  const commit = (next: FloatingPanelPosition) => {
    const clamped = clamp(next);
    setPosition(clamped);
    savePosition(clamped);
    onPositionChange?.(clamped);
  };

  if (!open || !mounted) return null;

  const panel = (
    <div

      ref={bindPanel}

      role="dialog"

      aria-modal="false"

      aria-labelledby={titleId}

      aria-describedby={minimized ? undefined : bodyId}

      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.defaultPrevented) {
          event.preventDefault();
          onClose();
        }
      }}

      style={{
        position: "fixed",
        left: 0,
        top: 0,
        transform: `translate(${position?.x ?? -9999}px, ${position?.y ?? -9999}px)`,
        width,
        zIndex: 60,
      }}

      className={cn(
        "overlay-panel pointer-events-auto flex max-h-[calc(100dvh-16px)] max-w-[calc(100vw-16px)] flex-col overflow-hidden border border-border bg-popover text-popover-foreground",
        className,
      )}
    >

      <div

        style={{ touchAction: "none" }}

        className="flex h-12 shrink-0 cursor-grab items-center gap-1 border-b border-border px-1.5 active:cursor-grabbing"

        onPointerDown={(event) => {
          if (
            event.button !== 0 ||
            (event.target as HTMLElement).closest("[data-panel-control]")
          ) {
            return;
          }
          const current = position ?? { x: 0, y: 0 };
          drag.current = {
            dx: event.clientX - current.x,
            dy: event.clientY - current.y,
            pointer: event.pointerId,
            moved: false,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}

        onPointerMove={(event) => {
          const active = drag.current;
          if (!active || active.pointer !== event.pointerId) return;
          active.moved = true;
          setPosition(
            clamp({
              x: event.clientX - active.dx,
              y: event.clientY - active.dy,
            }),
          );
        }}

        onPointerUp={(event) => {
          const active = drag.current;
          if (!active) return;
          drag.current = null;
          event.currentTarget.releasePointerCapture(event.pointerId);
          if (active.moved) {
            const next = clamp({
              x: event.clientX - active.dx,
              y: event.clientY - active.dy,
            });
            savePosition(next);
            onPositionChange?.(next);
          }
        }}

        onPointerCancel={() => {
          drag.current = null;
        }}
      >

        <button

          type="button"

          aria-describedby={hintId}

          aria-label="Move panel"

          onKeyDown={(event) => {
            if (event.key === "Home") {
              event.preventDefault();
              commit(defaultPosition ?? { x: window.innerWidth - width - 24, y: 168 });
              return;
            }
            const step = event.shiftKey ? 50 : 10;
            const delta: Record<string, [number, number]> = {
              ArrowLeft: [-step, 0],
              ArrowRight: [step, 0],
              ArrowUp: [0, -step],
              ArrowDown: [0, step],
            };
            const move = delta[event.key];
            if (!move || !position) return;
            event.preventDefault();
            commit({
              x: position.x + move[0],
              y: position.y + move[1],
            });
          }}

          className="inline-flex size-11 items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground"
        >

          <GripHorizontal className="size-3.5" strokeWidth={1.75} />

        </button>

        <p id={hintId} className="sr-only">
          Use the arrow keys to move the panel. Hold Shift to move further.
        </p>

        <p

          id={titleId}

          className="min-w-0 flex-1 truncate font-mono text-[12px] tracking-tight"
        >

          <span className="panel-active-square" aria-hidden="true" />{title}

        </p>

        <button

          type="button"

          data-panel-control

          aria-label={minimized ? "Restore panel" : "Minimize panel"}

          onClick={() => setMinimized(!minimized)}

          className="inline-flex size-11 items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground"
        >

          {minimized ? (
            <Plus className="size-3.5" strokeWidth={1.75} />
          ) : (
            <Minus className="size-3.5" strokeWidth={1.75} />
          )}

        </button>

        <button

          type="button"

          data-panel-control

          aria-label="Close overlay"

          onClick={onClose}

          className="inline-flex size-11 items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground"
        >

          <X className="size-3.5" strokeWidth={1.75} />

        </button>

      </div>

      {!minimized ? (
        <div id={bodyId} className="overlay-scroll">

          {children}

        </div>
      ) : null}

    </div>
  );

  return <ShadowPortal>
    {panel}
  </ShadowPortal>;
}
