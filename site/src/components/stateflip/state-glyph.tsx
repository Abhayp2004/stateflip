import type { UIState } from "@/lib/stateflip/types";

/** StateFlip's five marks share a 32-unit frame and a single stroke weight. */
export function StateGlyph({ state, className = "" }: { state: UIState; className?: string }) {
  return <svg
    className={`state-glyph ${className}`}
    viewBox="0 0 40 40"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.25"
    aria-hidden="true">

    {state === "loading" ? <><circle cx="20" cy="20" r="13" strokeDasharray="2 5" opacity=".45" /><path pathLength={1} d="M20 7a13 13 0 0 1 13 13" /></> :
      state === "empty" ? <path pathLength={1} d="M15 7H7v26h26V7h-8" /> :
        state === "error" ? <><path pathLength={1} d="M7 16V7h26v9M7 24v9h26v-9M16 16l8 8m0-8-8 8" /></> :
          state === "partial" ? <><path pathLength={1} d="M7 7h26v26H7z" /><path pathLength={1} d="M7 7h13v26H7z" fill="currentColor" stroke="none" /></> :
            state === "success" ? <><path pathLength={1} d="M7 7h26v26H7z" fill="currentColor" /><path pathLength={1} d="m13 20 5 5 10-11" stroke="var(--surface)" strokeWidth="1.5" /></> : <><path pathLength={1} d="M7 7h26v26H7zM7 20h26" /><path pathLength={1} d="M7 20h26v13H7z" fill="currentColor" /></>}

  </svg>;
}
