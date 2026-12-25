"use client";

import Link from "next/link";
import { GlowFrame } from "@/components/ui/glow-frame";
import {
  ArrowUpRight, CheckCircle2, CircleAlert, CircleDashed, Contrast,
  CodeXml, Inbox, RotateCcw, SlidersHorizontal,
} from "lucide-react";
import { useStateFlip } from "@/lib/stateflip/store";
import { useUIState } from "@/lib/stateflip/use-ui-state";
import { FORCED_STATES, type UIState } from "@/lib/stateflip/types";
import { SegmentedControl } from "@/components/interior/segmented-control";
import { UserList } from "@/components/stateflip/user-list";
import { DemoStage } from "@/components/stateflip/demo-stage";
import { InstallCommand } from "@/components/site/install-command";
import { Shortcut } from "@/components/site/shortcut";

const icons = {
  loading: CircleDashed,
  empty: Inbox,
  error: CircleAlert,
  success: CheckCircle2,
  partial: Contrast,
};

const options = FORCED_STATES.map(value => {
  const Icon = icons[value];
  return {
    value,
    label: <><Icon size={16} aria-hidden="true" />{value[0].toUpperCase() + value.slice(1)}</>,
  };
});

function LivePreview() {
  const flip = useStateFlip();
  const { status } = useUIState("UserList");

  function select(state: UIState) {
    flip.setForced("UserList", state);
    flip.setSelectedId("UserList");
  }

  return (
    <GlowFrame className="hero-viewport" id="live-demo" tabIndex={-1} role="region" aria-label="Live demo">
      <div className="preview-bar">
        <span translate="no"><CodeXml size={19} aria-hidden="true" /> UserList.tsx</span>
        <span className="preview-live">Live demo</span>
      </div>
      <DemoStage className="hero-users">
        <UserList title="Team members" />
      </DemoStage>
      <div className="preview-controls"
        style={{ "--selected": options.findIndex(option => option.value === status) } as React.CSSProperties}>
        <div className="preview-options">
          <span><SlidersHorizontal size={15} aria-hidden="true" /> Switch state</span>
          <button type="button" onClick={() => select("natural")}
            disabled={!flip.forced.UserList} title="Return to the app’s state">
            <RotateCcw size={13} aria-hidden="true" /> Reset
          </button>
        </div>
        <SegmentedControl label="UserList state" value={status} options={options}
          onValueChange={state => select(state as UIState)} />
        <span className="sr-only" role="status">UserList is in the {status} state</span>
      </div>
    </GlowFrame>
  );
}

export function Hero() {
  const flip = useStateFlip();

  return (
    <section id="overview" className="hero" aria-labelledby="hero-title">
      <div className="container hero-layout">
        <div className="hero-copy">
          <div className="hero-eyebrow mono">React developer tool</div>
          <h1 id="hero-title">Every UI state.<br /><em>One shortcut.</em></h1>
          <p>Switch between loading, empty, error, success, and partial data in your running React app. No stories or mock servers required.</p>
          <div className="hero-actions">
            <Link className="button-primary metallic-action" href="/playground">
              Open playground <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
            <InstallCommand />
          </div>
          <button className="shortcut-trigger" type="button"
            onClick={() => { flip.setCollapsed(false); flip.setOverlayOpen(true); }}
            aria-label="Open StateFlip overlay" aria-keyshortcuts="Control+Shift+U Meta+Shift+U">
            <Shortcut interactive /> <span>Open overlay</span>
            <span className="ann ann-no-mark ann-nw" data-note="Try it here" aria-hidden="true" />
          </button>
        </div>
        <LivePreview />
      </div>
    </section>
  );
}
