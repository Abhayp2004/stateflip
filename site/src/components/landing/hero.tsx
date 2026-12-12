"use client";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useReducedMotion } from "motion/react";
import { useStateFlip } from "@/lib/stateflip/store";
import { useUIState } from "@/lib/stateflip/use-ui-state";
import { UI_STATES, type UIState } from "@/lib/stateflip/types";
import { SegmentedControl } from "@/components/interior/segmented-control";
import { UserList } from "@/components/stateflip/user-list";
import { DemoStage } from "@/components/stateflip/demo-stage";
import { StateGlyph } from "@/components/stateflip/state-glyph";
import { InstallCommand } from "@/components/site/install-command";
import { Shortcut } from "@/components/site/shortcut";
import { RollingLabel } from "@/components/site/rolling-label";

export function Hero() {
  const reduce = useReducedMotion();
  const pointerX = useMotionValue(-200);
  const pointerY = useMotionValue(-200);
  const spotlightMask = useMotionTemplate`radial-gradient(160px circle at ${pointerX}px ${pointerY}px, black, transparent)`;
  const flip = useStateFlip();
  const { status } = useUIState("UserList");
  const forced = flip.resolve("UserList");
  return <section className="hero container" aria-labelledby="hero-title">

    <div className="hero-eyebrow mono">
      <span>StateFlip v0.1 — React dev tool</span>
      <span className="hero-coordinate">[ See every side of your UI ]</span>
    </div>

    <div className="hero-atmosphere" aria-hidden="true"><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="hero-orbit orbit-three" /></div>
    <h1 id="hero-title" className="hero-title">
      <span className="hero-line">
        <span className="reveal-word" style={{ "--word": 0 } as React.CSSProperties}>No</span>
        {" "}
        <span className="reveal-word" style={{ "--word": 1 } as React.CSSProperties}>stories.</span>
      </span>
      <span className="hero-line">
        <span className="reveal-word" style={{ "--word": 2 } as React.CSSProperties}>In</span>
        {" "}
        <span className="reveal-word" style={{ "--word": 3 } as React.CSSProperties}>your</span>
        {" "}
        <span className="reveal-word hero-editorial" style={{ "--word": 4 } as React.CSSProperties}>real</span>
        {" "}
        <span className="reveal-word hero-editorial" style={{ "--word": 5 } as React.CSSProperties}>app.</span>
      </span>
    </h1>

    <div className="hero-bottom">

      <div className="hero-copy">
        <h2>One shortcut.<span className="signal-square" aria-hidden="true" /></h2>
        <p>The loading screen. The empty list. The error you haven’t seen yet. Flip any state, right in the app you’re building.</p>
        <button
          className="shortcut-trigger"
          onClick={() => { flip.setCollapsed(false); flip.setOverlayOpen(true); }}
          aria-label="Open StateFlip overlay">
          <Shortcut />
          <ArrowUpRight size={16} aria-hidden="true" />
        </button>
        <InstallCommand />
        <Link className="text-link" href="/playground"><RollingLabel>Explore the Playground</RollingLabel><ArrowUpRight size={16} aria-hidden="true" /></Link>
        <div className="hero-stack mono"><span>Made for your stack</span><div><span>React</span><span>TypeScript</span><span>Next.js</span></div></div>
      </div>

      <div className="hero-viewport"
        onPointerMove={event => {
          if (reduce || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          pointerX.set(event.clientX - bounds.left);
          pointerY.set(event.clientY - bounds.top);
        }}>
        <motion.div className="hero-spotlight" aria-hidden="true" style={{ maskImage: spotlightMask }} />

        <div className="viewport-top mono">
          <span><span className="live-square" />Live in your React tree</span>
          <span>01 / UserList</span>
        </div>

        <div className="hero-demo">
          <div className="state-readout">
            <span className="mono">Current state</span>
            <div className="state-slot" aria-live="polite" aria-atomic="true">
              <span className="sr-only">{status}</span>
              <AnimatePresence initial={!reduce}>
                <motion.span className="state-slot-word" key={status} aria-hidden="true"
                  initial={reduce ? false : { y: "85%", rotateX: -45, opacity: 0 }}
                  animate={{ y: 0, rotateX: 0, opacity: 1 }}
                  exit={reduce ? { opacity: 0 } : { y: "-85%", rotateX: 45, opacity: 0 }}
                  transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 340, damping: 32 }}>
                  {status === "loading" ? "Loading…" : status.charAt(0).toUpperCase() + status.slice(1)}
                </motion.span>
              </AnimatePresence>
            </div>
            <StateGlyph state={status} />
            <span className="mono state-readout-foot">Same component.<br />Another possibility.</span>
          </div>
          <div className="hero-users">
            <DemoStage>
              <UserList />
            </DemoStage>
          </div>
        </div>

        <SegmentedControl
          label="UserList state"
          value={forced}
          options={UI_STATES.map(state => ({ value: state, label: state === "natural" ? "Auto" : state.charAt(0).toUpperCase() + state.slice(1) }))}
          onValueChange={next => { flip.setForced("UserList", next as UIState); flip.setSelectedId("UserList"); }} />

        <div className="viewport-caption mono">
          <span>↳ Choose a state. This is the real thing.</span>
          <span translate="no">React → UI</span>
        </div>

      </div>

    </div>

    <a className="hero-scroll mono" href="#how-it-works"><ArrowDown size={14} aria-hidden="true" /> A closer look</a>

  </section>;
}
