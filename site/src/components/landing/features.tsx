"use client";
import Link from "next/link";
import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { SegmentedControl } from "@/components/interior/segmented-control";
import { Tabs } from "radix-ui";
import {
  ArrowUpRight, BetweenHorizontalStart, Contrast, Cpu, Database, Globe2, Link2, MonitorSmartphone, Network,
} from "lucide-react";
import { NetworkCell, DataCell, LayoutCell, PreferencesCell, LocaleCell, DeviceCell } from "./deeper-testing";
import { CopyStateLink } from "./copy-state-link";
import { StateGlyph } from "@/components/stateflip/state-glyph";
import type { ForcedState, NetworkMode, FontScale } from "@/lib/stateflip/types";

const tests = [
  { name: "Page", icon: BetweenHorizontalStart, panel: PageCell },
  { name: "Network", icon: Network, panel: NetworkCell },
  { name: "Data", icon: Database, panel: DataCell },
  { name: "Layout", icon: MonitorSmartphone, panel: LayoutCell },
  { name: "Preferences", icon: Contrast, panel: PreferencesCell },
  { name: "Locale", icon: Globe2, panel: LocaleCell },
  { name: "Device", icon: Cpu, panel: DeviceCell },
  { name: "Share", icon: Link2, panel: ShareCell },
];

export function Features() {
  const [active, setActive] = useState("Page");
  return (
    <section className="chapter" id="features" aria-labelledby="features-title">
      <div className="container">
        <div className="chapter-head">
          <div>
            <p className="chapter-label mono">03 / Stress tests</p>
            <h2 id="features-title">Test the <em>edge cases.</em></h2>
          </div>
          <p>Choose a test and change the settings. Each preview runs independently of the rest of this page.</p>
        </div>
        <Tabs.Root value={active} onValueChange={setActive} className="test-lab">
          <Tabs.List className="test-choices" aria-label="Stress tests">
            {tests.map(({ name, icon: Icon }) => (
              <Tabs.Trigger key={name} value={name}><Icon size={17} aria-hidden="true" />{name}</Tabs.Trigger>
            ))}
          </Tabs.List>
          {tests.map(({ name, panel: Panel }) => (
            <Tabs.Content key={name} value={name} forceMount hidden={active !== name}>
              <Panel />
            </Tabs.Content>
          ))}
        </Tabs.Root>
        <div className="workflow-guide">
          <h3>From a UI state to a test</h3>
          <div>
            <p>Save a scenario in the overlay and replay it after a fix. In your app, run the edge-case matrix to sweep every component across its states and conditions at once, check accessibility, see which components react and copy a coverage report.</p>
            <p>Export the same scenario to Playwright, Cypress or Storybook.</p>
            <Link className="text-link" href="/docs#workflows">Explore testing workflows <ArrowUpRight size={15} aria-hidden="true" /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function ShareCell() {
  const [state, setState] = useState<ForcedState>("error");
  return (
    <article className="feature-cell">
      <h3>Reproduce a state</h3>
      <p>Choose a state and send a link to this page’s live demo.</p>
      <div className="toggle-lab">
        <div className="toggle-lab-controls">
          <span className="mono">UserList.tsx</span>
          <SegmentedControl label="State to share" value={state} onValueChange={v => setState(v as ForcedState)}
            options={["error", "empty", "partial"].map(value => ({ value, label: value }))} />
          <a className="text-link" href={"/?uistate=UserList:" + state + "#overview"} target="_blank" rel="noopener noreferrer">
            Open example <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
        <div className="share-url">
          <code translate="no">?uistate=UserList:<b>{state}</b></code>
          <CopyStateLink state={state} />
        </div>
      </div>
    </article>
  );
}

function PageCell() {
  const [rtl, setRtl] = useState(false);
  const [long, setLong] = useState(false);
  const [scale, setScale] = useState<FontScale>(100);
  const [network, setNetwork] = useState<NetworkMode>("normal");
  return (
    <article className="feature-cell">
      <h3>Page conditions</h3>
      <p>Change the reading direction, type size, or data in this profile.</p>
      <div className="toggle-lab">
        <div className="toggle-lab-controls">
          <label>Right to left<Switch checked={rtl} onCheckedChange={setRtl} aria-label="Preview right to left" /></label>
          <label>Long text<Switch checked={long} onCheckedChange={setLong} aria-label="Preview long text" /></label>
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
  );
}
