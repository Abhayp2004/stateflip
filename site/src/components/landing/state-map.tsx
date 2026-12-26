"use client";

import { useEffect, useRef, useState } from "react";
import { FileCode2, Pause, Play } from "lucide-react";
import { useStateFlip } from "@/lib/stateflip/store";
import { useUIState } from "@/lib/stateflip/use-ui-state";
import { FORCED_STATES, type ForcedState } from "@/lib/stateflip/types";
import { StatesGallery } from "./states-gallery";
import { CopyStateLink } from "./copy-state-link";

export function StateMap() {
  const region = useRef<HTMLElement>(null);
  const flip = useStateFlip();
  const { status } = useUIState("UserList");
  const current = status === "natural" ? "success" : status;
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const active = playing ? FORCED_STATES[index] : current;

  useEffect(() => {
    if (!playing) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setPlaying(false);
    });
    if (region.current) observer.observe(region.current);
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndex(value => (value + 1) % FORCED_STATES.length);
    }, 2400);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [playing]);

  function showState(state: ForcedState) {
    setPlaying(false);
    flip.setForced("UserList", state);
    flip.setSelectedId("UserList");
    const demo = document.getElementById("live-demo");
    demo?.focus({ preventScroll: true });
    demo?.scrollIntoView({ block: "center" });
  }

  return (
    <section ref={region} id="states" className="chapter state-map-section" aria-labelledby="states-title">
      <div className="container">
        <div className="chapter-head">
          <div>
            <p className="chapter-label mono">01 / State explorer</p>
            <h2 id="states-title">One component. <em>Five states.</em></h2>
          </div>
          <p>Select a state to try it in the live demo, or copy a link to share the current view.</p>
        </div>
        <div className="map-console">
          <div className="map-toolbar">
            <span translate="no"><FileCode2 size={16} aria-hidden="true" /> UserList.tsx</span>
            <div className="map-actions">
              <button type="button" aria-pressed={playing} onClick={() => {
                if (!playing) setIndex((FORCED_STATES.indexOf(current) + 1) % FORCED_STATES.length);
                else flip.setForced("UserList", active);
                setPlaying(!playing);
              }}>
                {playing ? <Pause size={14} /> : <Play size={14} />}
                {playing ? "Pause" : "Cycle states"}
              </button>
              <CopyStateLink state={active} />
            </div>
          </div>
          <StatesGallery active={active} onSelect={showState} />
        </div>
      </div>
    </section>
  );
}
