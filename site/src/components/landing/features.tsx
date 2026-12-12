"use client";
import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { SegmentedControl } from "@/components/interior/segmented-control";
import { Shortcut } from "@/components/site/shortcut";
import { StateGlyph } from "@/components/stateflip/state-glyph";
import type { NetworkMode, FontScale } from "@/lib/stateflip/types";
import { StateStream } from "./feature-motion";
export function Features() {
  const [rtl, setRtl] = useState(false);
  const [long, setLong] = useState(false);
  const [scale, setScale] = useState<FontScale>(100);
  const [network, setNetwork] = useState<NetworkMode>("normal");
  const [sharedState, setSharedState] = useState("error");
  return <section className="section features-section" aria-labelledby="features-title">
    <div className="container">
      <div className="section-heading">
        <p className="mono">03 / Beyond the happy path</p>
        <h2 id="features-title">The little things.<br />Under control.</h2>
        <p>Test the conditions that a perfect<br />mockup never shows you.</p>
      </div>
      <div className="feature-grid">

        <article className="feature-cell feature-toggles">
          <span className="mono">01 — Page conditions</span>
          <h3>Give your layout<br />a harder day.</h3>
          <p>Long names. Bigger type. Another direction.<br />Find the edges before your users do.</p>
          <div className="toggle-lab">
            <div className="toggle-lab-controls">
              <label>Right to Left<Switch checked={rtl} onCheckedChange={setRtl} aria-label="Preview right to left" /></label>
              <label>Long Text<Switch checked={long} onCheckedChange={setLong} aria-label="Preview long text" /></label>
              <span className="mono">Font scale</span>
              <SegmentedControl
                label="Preview font scale"
                value={String(scale)}
                onValueChange={v => setScale(Number(v) as FontScale)}
                options={[100, 125, 150].map(v => ({ value: String(v), label: `${v}%` }))} />
              <span className="mono">Fetch</span>
              <SegmentedControl
                label="Preview fetch"
                value={network}
                onValueChange={v => setNetwork(v as NetworkMode)}
                options={[{ value: "normal", label: "Normal" }, { value: "slow", label: "Slow" }, { value: "fail", label: "Fail" }]} />
            </div>
            <div
              className="toggle-preview"
              dir={rtl ? "rtl" : "ltr"}
              style={{ fontSize: `${scale}%` }}
              aria-live="polite">
              <span className="preview-avatar">AL</span>
              {network === "fail" ? <><StateGlyph state="error" /><p>Couldn’t load profile.</p></> : network === "slow" ? <><StateGlyph state="loading" /><p>Waiting for the request…</p></> : <><strong>
                {long ? "Alexandra Lindström-Watanabe" : "Alex Lind"}
              </strong><p>
                  {long ? "Senior product designer, international experiences" : "Product designer"}
                </p></>}
              <span className="mono">Layout preview</span>
            </div>
          </div>
        </article>

        <article className="feature-cell feature-isolation">
          <span className="mono">02 — Shadow DOM</span>
          <div className="isolation-art" aria-hidden="true">
            <svg viewBox="0 0 400 180" fill="none">
              <g className="isolation-planes"><path d="m200 8 112 54-112 54L88 62Z" fill="var(--surface-2)" stroke="var(--line-strong)" /><path d="m200 36 112 54-112 54L88 90Z" fill="var(--surface)" stroke="var(--line-strong)" /><path d="m200 64 112 54-112 54L88 118Z" fill="var(--surface-2)" stroke="var(--signal)" /><path d="m172 117 18 10 38-19" stroke="var(--signal-ink)" strokeWidth="2" /></g>
            </svg>
            <span className="mono">Your CSS / Our CSS</span>
          </div>
          <h3>A world of its own.</h3>
          <p>The overlay lives in Shadow DOM.<br />Your styles stay yours.</p>
        </article>

        <article className="feature-cell feature-share">
          <span className="mono">03 — Reproducible by URL</span>
          <h3>“Here. This state.”</h3>
          <p>Share the exact view. Skip the instructions.</p>
          <div className="share-url" translate="no">
            <span>your-app.dev/people</span>
            <span key={sharedState} className="url-state">?uistate=UserList:{sharedState}</span>
          </div>
          <div className="share-options">
            {["error", "empty", "partial"].map(state => <button key={state} aria-pressed={sharedState === state} onClick={() => setSharedState(state)}>
              {state}
            </button>)}
          </div>
        </article>

        <article className="feature-cell feature-production">
          <span className="mono">04 — Development only</span>
          <h3>Nothing to ship.</h3>
          <div className="build-diagram">
            <div>
              <span className="mono">Dev</span>
              <span className="build-bar">App + overlay</span>
            </div>
            <div>
              <span className="mono">Prod</span>
              <span className="prod-bar">App</span>
              <strong>0 B<span className="mono">of overlay</span></strong>
            </div>
          </div>
          <p>Stripped from production builds.<br />Your customers never see it.</p>
        </article>

        <article className="feature-cell feature-keyboard">
          <span className="mono">05 — Keyboard first</span>
          <Shortcut />
          <h3>Keep your hands<br />where they are.</h3>
          <p>Open, select, flip. Move the panel<br />with arrow keys. Escape to close.</p>
        </article>

        <StateStream />

      </div>
    </div>
  </section>;
}
