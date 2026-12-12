"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";

const ROWS = [
  { component: "UserList", state: "loading", mark: "◌" },
  { component: "ProfileCard", state: "success", mark: "✓" },
  { component: "ActivityFeed", state: "empty", mark: "□" },
  { component: "UserList", state: "error", mark: "×" },
  { component: "ProfileCard", state: "partial", mark: "◧" },
];

export function StateStream() {
  const [paused, setPaused] = useState(false);
  return <article className="feature-cell feature-stream" data-paused={paused}>
    <div className="stream-heading"><span className="mono">06 — One overlay, every component</span><button className="stream-pause" onClick={() => setPaused(value => !value)} aria-label={paused ? "Play component stream" : "Pause component stream"}>{paused ? <Play size={14} /> : <Pause size={14} />}</button></div>
    <div className="state-stream" aria-hidden="true"><div className="state-stream-track">{[...ROWS, ...ROWS].map((row, i) => <div className="stream-row" key={i}><span className="stream-mark">{row.mark}</span><code>{row.component}</code><span className="stream-state">{row.state}</span><span className="stream-index">0{i % ROWS.length + 1}</span></div>)}</div></div>
    <div className="stream-copy"><h3>A whole app.<br />Within reach.</h3><p>Move between registered components.<br />Give each one a different reality.</p></div>
  </article>;
}
