"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  Activity, Check, ChevronDown, CircleAlert, CircleCheck, CircleDashed, Contrast,
  Inbox, Layers2, LayoutGrid, Link2, PanelRightOpen, RotateCcw, SlidersHorizontal,
  UserRound, Users, Waves,
} from "lucide-react";
import { SegmentedControl } from "@/components/interior/segmented-control";
import { Shortcut } from "@/components/site/shortcut";
import { ActivityFeed } from "@/components/stateflip/activity-feed";
import { DemoStage } from "@/components/stateflip/demo-stage";
import { OverlayPanel } from "@/components/stateflip/overlay-panel";
import { ProfileCard } from "@/components/stateflip/profile-card";
import { StateBoundary } from "@/components/stateflip/state-boundary";
import { UserList } from "@/components/stateflip/user-list";
import { Switch } from "@/components/ui/switch";
import { StateFlipProvider, useStateFlip } from "@/lib/stateflip/store";
import {
  DEFAULT_GLOBALS, FONT_SCALES, NETWORK_MODES, UI_STATES,
  type FontScale, type NetworkMode, type UIState,
} from "@/lib/stateflip/types";
import "./playground.css";

const targets = [
  { value: "*", label: "Page", icon: LayoutGrid },
  { value: "UserList", label: "UserList", icon: Users },
  { value: "Profile", label: "Profile", icon: UserRound },
  { value: "Feed", label: "Feed", icon: Activity },
].map(({ value, label, icon: Icon }) => ({
  value,
  label: <><Icon size={16} aria-hidden="true" />{label}</>,
}));

const stateIcons = {
  natural: Layers2,
  loading: CircleDashed,
  empty: Inbox,
  error: CircleAlert,
  success: CircleCheck,
  partial: Contrast,
};

const states = UI_STATES.map(value => {
  const Icon = stateIcons[value];
  return {
    value,
    label: <><Icon size={15} aria-hidden="true" />{value[0].toUpperCase() + value.slice(1)}</>,
  };
});

function WorkspaceActions() {
  const { copyShareLink, toggleOverlay, overlayOpen } = useStateFlip();
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (copy === "idle") return;
    const timer = window.setTimeout(() => setCopy("idle"), copy === "failed" ? 5000 : 2000);
    return () => window.clearTimeout(timer);
  }, [copy]);

  async function share() {
    try {
      await copyShareLink();
      setCopy("copied");
    } catch {
      setCopy("failed");
    }
  }

  return (
    <div className="lab-actions" id="playground-actions">
      <button type="button" onClick={share} aria-live="polite">
        {copy === "copied" ? <Check size={16} aria-hidden="true" /> : <Link2 size={16} aria-hidden="true" />}
        {copy === "copied" ? "Copied" : "Copy link"}
      </button>
      {copy === "failed" && <p role="alert">Copy the link from your address bar.</p>}
      <button type="button" className="lab-launch" onClick={toggleOverlay}
        aria-expanded={overlayOpen} aria-keyshortcuts="Control+Shift+U Meta+Shift+U">
        <PanelRightOpen size={16} aria-hidden="true" />
        {overlayOpen ? "Hide overlay" : "Open overlay"}
        <Shortcut interactive />
      </button>
    </div>
  );
}

function Conditions() {
  const { globals, setGlobals } = useStateFlip();
  const [expanded, setExpanded] = useState(false);
  const changed = Object.keys(DEFAULT_GLOBALS).some(key =>
    globals[key as keyof typeof globals] !== DEFAULT_GLOBALS[key as keyof typeof globals]
  );

  return (
    <section className="lab-conditions" data-expanded={expanded}>
      <h2>
        <span className="lab-conditions-heading">Page conditions</span>
        <button type="button" onClick={() => setExpanded(!expanded)}
          aria-controls="condition-controls" aria-expanded={expanded}>
          <SlidersHorizontal size={15} aria-hidden="true" />
          Page conditions
          {changed && <span className="lab-changed">Active</span>}
          <ChevronDown size={16} aria-hidden="true" />
        </button>
      </h2>
      <div id="condition-controls">
        <label>Right to left<Switch checked={globals.rtl}
          onCheckedChange={rtl => setGlobals({ rtl })} aria-label="Right to left" /></label>
        <label>Long text<Switch checked={globals.longText}
          onCheckedChange={longText => setGlobals({ longText })} aria-label="Long text" /></label>
        <p>Font scale</p>
        <SegmentedControl label="Font scale" value={String(globals.fontScale)}
          onValueChange={value => setGlobals({ fontScale: Number(value) as FontScale })}
          options={FONT_SCALES.map(scale => ({ value: String(scale), label: scale + "%" }))} />
        <p>Network</p>
        <SegmentedControl label="Network" value={globals.network}
          onValueChange={value => setGlobals({ network: value as NetworkMode })}
          options={NETWORK_MODES.map(value => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} />
      </div>
    </section>
  );
}

function Inspector() {
  const flip = useStateFlip();
  const target = flip.selectedId ?? "UserList";
  const state = target === "*" ? flip.pageForced : flip.forced[target] ?? "natural";
  function changeState(value: string) {
    if (target === "*") flip.setPageForced(value as UIState);
    else flip.setForced(target, value as UIState);
  }

  return (
    <aside className="lab-inspector" aria-label="Preview controls">
      <section className="lab-target">
        <div className="lab-row">
          <h2>Component</h2>
          <button type="button" className="lab-reset" onClick={flip.reset}>
            <RotateCcw size={14} aria-hidden="true" />Reset all
          </button>
        </div>
        <SegmentedControl label="Component" value={target}
          className="lab-components" onValueChange={flip.setSelectedId} options={targets} />
        <h2>UI state</h2>
        <SegmentedControl label="UI state" className="lab-states"
          value={state} onValueChange={changeState} options={states} />
        <div className="sr-only" role="status">
          {target === "*" ? "Whole page" : target} set to {state}.
        </div>
      </section>
      <Conditions />
    </aside>
  );
}

function Workspace({ children }: { children: ReactNode }) {
  const { selectedId } = useStateFlip();
  const active = (id: string) => selectedId === id || selectedId === "*" ? "lab-selected" : "";

  return (
    <main id="content" className="container state-lab">
      <header className="lab-heading">
        <div>
          <h1>Playground<span>.</span></h1>
          <p>Choose a component and switch its state in the live preview.</p>
        </div>
        <WorkspaceActions />
      </header>
      <div className="lab-layout">
        <Inspector />
        <section aria-label="Live preview" className="lab-preview">
          <header className="lab-row lab-preview-header">
            <h2><Waves size={20} aria-hidden="true" />Harbor <span>/</span> <span>People</span></h2>
            <span className="lab-live">Live preview</span>
          </header>
          <DemoStage className="lab-stage">
            <div className="lab-cards">
              <StateBoundary name="UserList" className={active("UserList")}>
                <UserList title="Team" />
              </StateBoundary>
              <StateBoundary name="Profile" className={active("Profile")}>
                <ProfileCard />
              </StateBoundary>
              <StateBoundary name="Feed" className={active("Feed")}>
                <ActivityFeed />
              </StateBoundary>
            </div>
          </DemoStage>
        </section>
      </div>
      {children}
      <OverlayPanel placement="floating" launcherAfterId="playground-actions" />
    </main>
  );
}

export function PlaygroundApp({ children }: { children: ReactNode }) {
  return (
    <StateFlipProvider persist="url">
      <Workspace>{children}</Workspace>
    </StateFlipProvider>
  );
}
