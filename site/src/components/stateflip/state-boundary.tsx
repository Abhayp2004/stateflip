"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useUIState } from "@/lib/stateflip/use-ui-state";
import { useStateFlip } from "@/lib/stateflip/store";

export function StateBoundary({
  name,
  children,
  className,
}: {
  name: string;
  children: ReactNode;
  className?: string;
}) {
  const { status, forced } = useUIState(name);
  const { overlayOpen, selectedId, setSelectedId, setCollapsed, setOverlayOpen } = useStateFlip();
  const active = selectedId === name && overlayOpen;

  return (
    <div

      className={cn(
        "state-boundary",
        className,
      )}

      data-stateflip={name}

      data-ui-state={status}
      data-forced={forced || undefined}
      data-active={active || undefined}
    >

      <div className="boundary-tag-row">
        <button

          type="button"

          onClick={() => { setSelectedId(name); setCollapsed(false); setOverlayOpen(true); }}
          aria-label={`Inspect ${name}: ${status}`}
          aria-pressed={active}

          className="boundary-tag"
        >

          <span translate="no">
            {name}
          </span>

          <span className="">
            {status}
          </span>

        </button>
      </div>

      {children}

    </div>
  );
}
