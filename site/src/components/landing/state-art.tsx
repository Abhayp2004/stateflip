import { useId } from "react";
import type { ForcedState } from "@/lib/stateflip/types";

/** Original, scalable illustrations built from StateFlip's geometric state marks. */
export function StateArt({ state }: { state: ForcedState }) {
  const id = useId().replace(/:/g, "");
  const metal = `${id}-metal`;
  const shade = `${id}-shade`;
  const grid = `${id}-grid`;
  return <svg className={`state-art art-${state}`} viewBox="0 0 480 320" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id={metal} x1="100" y1="60" x2="350" y2="290" gradientUnits="userSpaceOnUse"><stop stopColor="var(--art-highlight)" /><stop offset=".48" stopColor="var(--art-main)" /><stop offset="1" stopColor="var(--art-shadow)" /></linearGradient>
      <linearGradient id={shade} x1="140" y1="40" x2="300" y2="290" gradientUnits="userSpaceOnUse"><stop stopColor="var(--art-main)" /><stop offset="1" stopColor="var(--art-shadow)" /></linearGradient>
      <pattern id={grid} width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" fill="currentColor" opacity=".16" /></pattern>
    </defs>
    <rect width="480" height="320" fill={`url(#${grid})`} />
    <ellipse className="art-ground" cx="242" cy="274" rx="116" ry="12" fill="var(--art-shadow)" opacity=".12" />
    <g className="art-object">
      {state === "loading" && <>
        {[0, 1, 2, 3, 4].map(i => <ellipse key={i} cx="240" cy={208 - i * 28} rx={106 - i * 8} ry={42 - i * 3} stroke={`url(#${metal})`} strokeWidth="13" className="art-ring" style={{ "--ring": i } as React.CSSProperties} />)}
        <path d="M240 52v188" stroke="var(--art-shadow)" opacity=".35" strokeDasharray="2 6" />
        <circle cx="240" cy="58" r="7" fill="var(--art-shadow)" />
      </>}
      {state === "empty" && <>
        <path d="m142 96 54-30 142 54-54 31Z" fill="var(--art-highlight)" />
        <path d="m284 151 54-31v123l-54 31Z" fill={`url(#${shade})`} />
        <path d="M142 96v123l142 55V151Zm26 38 90 35v66l-90-35Z" fill={`url(#${metal})`} fillRule="evenodd" />
        <path d="m168 134 26 10v45l64 25v21l-90-35Z" fill="var(--art-shadow)" opacity=".65" />
        <path d="m142 96 142 55v123M168 134v66l90 35" stroke="var(--art-highlight)" opacity=".8" />
        <path d="m112 242 112 42 146-83" stroke="var(--art-shadow)" strokeDasharray="2 5" opacity=".4" />
      </>}
      {state === "error" && <>
        <g className="art-fragment-one"><path d="m124 100 36-20 108 42-30 39 8 35-122-47Z" fill={`url(#${metal})`} /><path d="m124 149 122 47v20l-122-47Z" fill="var(--art-shadow)" /><path d="m124 100 122 47" stroke="var(--art-highlight)" /></g>
        <g className="art-fragment-two"><path d="m264 151 24-35 80 32-36 20Z" fill="var(--art-highlight)" /><path d="m264 151 68 17v81l-114-44 38-20Z" fill={`url(#${metal})`} /><path d="m332 168 36-20v81l-36 20Z" fill="var(--art-shadow)" /></g>
        <path d="m265 72-8 23m44-3-20 16m-48-39 2 23" stroke="var(--art-shadow)" strokeWidth="2" />
      </>}
      {state === "success" && <>
        <path d="m142 122 94-54 112 65v108l-94 54-112-65Z" fill={`url(#${shade})`} />
        <path d="m142 122 94-54 112 65-94 54Z" fill="var(--art-highlight)" />
        <path d="m142 122 112 65v108l-112-65Z" fill={`url(#${metal})`} />
        <path d="m171 193 25 31 33-46" stroke="var(--art-highlight)" strokeWidth="10" strokeLinecap="square" />
        <path d="m254 187 94-54" stroke="var(--art-highlight)" opacity=".7" />
        <path d="m207 107 29-16 58 34-29 17Z" stroke="var(--art-shadow)" opacity=".3" />
      </>}
      {state === "partial" && <>
        {Array.from({ length: 4 }, (_, row) => Array.from({ length: 4 }, (_, col) => {
          const x = 138 + col * 36 + row * 18;
          const y = 128 + row * 27 - col * 20;
          const filled = col < 2;
          return <g key={`${row}-${col}`} opacity={filled ? 1 : .5}><path d={`m${x} ${y} 32-18 16 24-32 18Z`} fill={filled ? `url(#${metal})` : "none"} stroke={filled ? "var(--art-highlight)" : "var(--art-shadow)"} strokeWidth=".8" />{filled && <path d={`m${x} ${y}v19l16 24 32-18v-19l-32 18Z`} fill={`url(#${shade})`} />}</g>;
        }))}
      </>}
    </g>
  </svg>;
}
