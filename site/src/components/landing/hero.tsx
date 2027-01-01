"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight, Braces, CheckCircle2, CircleAlert, CircleDashed, Contrast,
  FileCode2, Inbox, PanelsTopLeft, RotateCcw, SlidersHorizontal,
} from "lucide-react";
import { useStateFlip } from "@/lib/stateflip/store";
import { useUIState } from "@/lib/stateflip/use-ui-state";
import { FORCED_STATES, type UIState } from "@/lib/stateflip/types";
import { USERS } from "@/lib/stateflip/data";
import { SegmentedControl } from "@/components/interior/segmented-control";
import { UserList, visibleUsers } from "@/components/stateflip/user-list";
import { DemoStage } from "@/components/stateflip/demo-stage";
import { InstallCommand } from "@/components/site/install-command";
import { Shortcut } from "@/components/site/shortcut";
import { GlowFrame } from "@/components/ui/glow-frame";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CopyStateLink } from "./copy-state-link";

const icons = {
  loading: CircleDashed, empty: Inbox, error: CircleAlert, success: CheckCircle2, partial: Contrast,
};

const options = FORCED_STATES.map(value => {
  const Icon = icons[value];
  return {
    value,
    label: <><Icon size={17} aria-hidden="true" />{value[0].toUpperCase() + value.slice(1)}</>,
  };
});

function Inputs({ status, error }: { status: UIState; error: string | null }) {
  const rows = visibleUsers(status);
  return (
    <div className="preview-inputs">
      <span className="mono">Component data · summary</span>
      <pre><code>{'{\n  loading: '}<b>{String(status === "loading")}</b>
        {',\n  error: '}<b>{JSON.stringify(error)}</b>
        {',\n  data: ['}
        {rows.map(user => <span key={user.id}>{'\n    { id: '}<b>{JSON.stringify(user.id)}</b>{', name: '}<b>{JSON.stringify(user.name)}</b>{' },'}</span>)}
        {rows.length > 0 ? '\n  ]\n}' : ']\n}'}
      </code></pre>
    </div>
  );
}

function LivePreview() {
  const flip = useStateFlip();
  const { status, error } = useUIState("UserList", { data: USERS });
  const [inspect, setInspect] = useState(false);
  const toggleLabel = inspect ? "Show component" : "Inspect data";
  const ViewIcon = inspect ? PanelsTopLeft : Braces;

  function select(state: UIState) {
    flip.setForced("UserList", state);
    flip.setSelectedId("UserList");
  }

  return (
    <GlowFrame className="hero-viewport" id="live-demo" tabIndex={-1} role="region" aria-label="Live demo">
      <div className="preview-bar">
        <span className="preview-file" translate="no"><FileCode2 size={17} aria-hidden="true" /> UserList.tsx</span>
        <div className="preview-tools">
          <span className="preview-live">Live</span>
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" aria-label={toggleLabel} aria-pressed={inspect} onClick={() => setInspect(!inspect)}>
                <ViewIcon size={17} aria-hidden="true" />
              </button>
            </TooltipTrigger>
            <TooltipContent sideOffset={4}>{toggleLabel}</TooltipContent>
          </Tooltip>
          <CopyStateLink state={status === "natural" ? "success" : status} />
        </div>
      </div>
      <div className="preview-canvas">
        {inspect ? <Inputs status={status} error={error} /> :
          <DemoStage className="hero-users"><UserList title="Team members" heading="h2" /></DemoStage>}
      </div>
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
          <div className="hero-eyebrow mono">React developer tools</div>
          <h1 id="hero-title">Every UI state.<br /><em>One shortcut.</em></h1>
          <p>Switch between loading, empty, error, success, and partial data on any connected component in your running React app.</p>
          <div className="hero-actions">
            <Link className="button-primary metallic-action" href="/playground">
              Open playground <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
            <InstallCommand />
          </div>
          <button className="shortcut-trigger" type="button"
            onClick={() => { flip.setCollapsed(false); flip.setOverlayOpen(true); }}
            aria-label="Open StateFlip overlay" aria-keyshortcuts="Control+Shift+U Meta+Shift+U">
            <Shortcut interactive /> <span>Open the overlay</span>
          </button>
        </div>
        <LivePreview />
      </div>
    </section>
  );
}
