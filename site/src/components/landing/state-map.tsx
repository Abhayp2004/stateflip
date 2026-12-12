"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import { StateGlyph } from "@/components/stateflip/state-glyph";
import { useStateFlip } from "@/lib/stateflip/store";
import type { ForcedState } from "@/lib/stateflip/types";

const STATES: ForcedState[] = ["loading", "empty", "error", "success", "partial"];
const CAPTIONS = ["Give the skeleton a moment in the spotlight.", "A blank slate still deserves a good design.", "Make the recovery as good as the happy path.", "Everything arrived. Every detail in place.", "Some data is still a real-world scenario."];

export function StateMap() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [inView, setInView] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const root = useRef<HTMLElement>(null);
  const flip = useStateFlip();

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(media.matches);
    const visibility = () => setPageVisible(!document.hidden);
    sync();
    visibility();
    media.addEventListener("change", sync);
    document.addEventListener("visibilitychange", visibility);
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: .2 });
    if (root.current) observer.observe(root.current);
    return () => {
      media.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", visibility);
      observer.disconnect();
    };
  }, []);

  const running = playing && inView && !reduced && pageVisible;
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setActive(value => (value + 1) % STATES.length), 2600);
    return () => window.clearInterval(timer);
  }, [running]);

  function tryState() {
    flip.setForced("UserList", STATES[active]);
    flip.setSelectedId("UserList");
    const demo = document.getElementById("live-demo");
    demo?.focus({ preventScroll: true });
    demo?.scrollIntoView({ block: "center" });
  }

  return <section ref={root} className="section state-map-section" aria-labelledby="map-title" data-running={running}>
    <div className="container state-map-layout">
      <div className="map-copy">
        <span className="section-tag mono">A different point of view</span>
        <h2 id="map-title">One component.<br /><span>Every possibility.</span></h2>
        <p>Your UI is more than its happy path. Explore the states hiding in the same React tree, without leaving your app.</p>
        <div className="map-legend"><span className="live-square" /><span className="mono">Five states. One real component.</span></div>
        <button className="text-link" onClick={tryState}>Try {STATES[active]} in the live demo <ArrowUpRight size={16} aria-hidden="true" /></button>
      </div>
      <div className="map-console">
        <div className="map-toolbar mono"><span>State explorer / UserList.tsx</span><button onClick={() => setPlaying(value => !value)} disabled={reduced} aria-label={playing && !reduced ? "Pause state animation" : "Play state animation"}>{playing && !reduced ? <Pause size={13} /> : <Play size={13} />}<span>{reduced ? "Manual" : playing ? "Pause" : "Play"}</span></button></div>
        <div className="component-map">
          <svg className="map-connections" viewBox="0 0 600 340" preserveAspectRatio="none" aria-hidden="true">
            {STATES.map((state, index) => <g key={state} className={index === active ? "connection-active" : ""}>
              <path d={`M300 98 V145 Q300 164 ${60 + index * 120} 164 V234`} />
              <path className="connection-packet" d={`M300 98 V145 Q300 164 ${60 + index * 120} 164 V234`} pathLength="100" />
            </g>)}
          </svg>
          <div className="map-root"><span className="map-root-icon"><StateGlyph state="natural" /></span><div><span className="mono">Your component</span><strong>&lt;UserList /&gt;</strong></div><span className="map-root-dot" /></div>
          <div className="map-nodes">{STATES.map((state, index) => <button key={state} className="map-node" aria-label={`Explore ${state} state`} aria-pressed={index === active} onClick={() => { setPlaying(false); setActive(index); }}><span className="map-node-glyph"><StateGlyph state={state} /></span><span>{state}</span><span className="map-node-index">0{index + 1}</span></button>)}</div>
        </div>
        <div className="map-console-footer"><span className="map-state-label"><span className="live-square" />{STATES[active]}</span><p>{CAPTIONS[active]}</p><span className="mono">0{active + 1} / 05</span></div>
      </div>
    </div>
  </section>;
}
