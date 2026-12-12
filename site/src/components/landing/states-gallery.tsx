"use client";
import { ArrowUpRight } from "lucide-react";
import { StateArt } from "./state-art";
import { useStateFlip } from "@/lib/stateflip/store";
import type { ForcedState } from "@/lib/stateflip/types";
const STATES: { state: ForcedState; description: string }[] = [{ state: "loading", description: "While the request takes its time." }, { state: "empty", description: "When there’s nothing to show." }, { state: "error", description: "When the happy path ends." }, { state: "success", description: "When everything comes through." }, { state: "partial", description: "When only some of it arrives." }];
export function StatesGallery() {
  const flip = useStateFlip();
  return <section className="section gallery-section editorial-gallery" aria-labelledby="states-title">
    <div className="container">
      <div className="section-heading">
        <p className="mono">02 / The full picture</p>
        <h2 id="states-title">A little more<br /><em>than the happy path.</em></h2>
        <p>Build for the other four, too.<br />Select a frame to flip the live demo.</p>
      </div>
      <div className="state-gallery">
        {STATES.map(({ state, description }, i) => <button
          className={`state-cell editorial-state state-poster-${state}`}
          key={state}
          aria-pressed={flip.resolve("UserList") === state}
          onClick={() => {
            flip.setForced("UserList", state);
            flip.setSelectedId("UserList");
            const demo = document.getElementById("live-demo");
            demo?.focus({ preventScroll: true });
            demo?.scrollIntoView({ block: "center" });
          }}>
          <span className="poster-meta mono"><span>Study 0{i + 1}<span className="poster-series"> / UI states</span></span><ArrowUpRight size={18} aria-hidden="true" /></span>
          <StateArt state={state} />
          <div className="poster-caption">
          <h3>
            {state}
          </h3>
          <p>
            {description}
          </p>
          <span className="state-cell-action mono">Try this state ↗</span>
          </div>
        </button>)}
      </div>
    </div>
  </section>;
}
