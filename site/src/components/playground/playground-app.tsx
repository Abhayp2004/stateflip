"use client";
import { useEffect } from "react";
import { ArrowUpRight } from "lucide-react";
import { OverlayPanel } from "@/components/stateflip/overlay-panel";
import { UserList } from "@/components/stateflip/user-list";
import { ProfileCard } from "@/components/stateflip/profile-card";
import { ActivityFeed } from "@/components/stateflip/activity-feed";
import { DemoStage } from "@/components/stateflip/demo-stage";
import { StateBoundary } from "@/components/stateflip/state-boundary";
import { StateFlipProvider, useStateFlip } from "@/lib/stateflip/store";
import { Shortcut } from "@/components/site/shortcut";
function Workspace() {
  const { setCollapsed, setOverlayOpen } = useStateFlip();
  useEffect(() => {
    if (window.innerWidth >= 1024) return;
    const timer = window.setTimeout(() => { setCollapsed(true); setOverlayOpen(false); }, 0);
    return () => window.clearTimeout(timer);
  }, [setCollapsed, setOverlayOpen]);
  return <main id="content" className="container playground-page">
    <div className="playground-heading">
      <div>
        <p className="mono">The playground / Live React app</p>
        <h1>Go on. Break the view.</h1>
      </div>
      <p>Meet Harbor, a small demo workspace.<br />Its components are real. Their next state is up to you.</p>
    </div>
    <div className="playground-workspace">
      <div className="harbor-viewport">
        <header className="harbor-topbar">
          <span className="harbor-brand" translate="no"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M4 5v14m16-14v14M4 12h16M8 5v4m8-4v4M8 15v4m8-4v4" />
          </svg>Harbor</span>
          <span className="mono">Acme workspace ↗</span>
        </header>
        <div className="harbor-breadcrumb">
          <span>Workspace / People</span>
          <span className="mono">12 seats · us-east</span>
        </div>
        <div className="harbor-content">
          <div className="harbor-heading">
            <div>
              <h2>Your people.</h2>
              <p>A good team makes room for everyone.</p>
            </div>
            <span className="mono">Overview / 01</span>
          </div>
          <DemoStage>
            <div className="harbor-cards">
              <StateBoundary name="UserList">
                <UserList title="Team" />
              </StateBoundary>
              <StateBoundary name="Profile">
                <ProfileCard />
              </StateBoundary>
              <StateBoundary name="Feed">
                <ActivityFeed />
              </StateBoundary>
            </div>
          </DemoStage>
        </div>
      </div>
      <aside className="playground-rail">
        <span className="mono">Your control room</span>
        <Shortcut />
        <p>Pick a component, then a state.<br />Everything happens in this live view.</p>
        <button className="button-primary" onClick={() => { setCollapsed(false); setOverlayOpen(true); }}>Open the Overlay <ArrowUpRight size={14} /></button>
        <ol>
          <li>01 — Choose Team, Profile, or Feed</li>
          <li>02 — Force any of the five states</li>
          <li>03 — Try the global page toggles</li>
          <li>04 — Copy a link to this exact view</li>
        </ol>
      </aside>
    </div>
    <OverlayPanel placement="floating" />
  </main>;
}
export function PlaygroundApp() {
  return <StateFlipProvider persist="url" defaultOpen>
    <Workspace />
  </StateFlipProvider>;
}
