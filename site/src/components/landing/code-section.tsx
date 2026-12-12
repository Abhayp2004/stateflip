"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CodeBlock } from "@/components/site/code-block";
import { Shortcut } from "@/components/site/shortcut";
import { StateGlyph } from "@/components/stateflip/state-glyph";
import { useStateFlip } from "@/lib/stateflip/store";
const STEPS = [
  { title: "Wrap your app.", label: "01 — Install & wrap", body: "Put StateFlipProvider around the tree you already run. Your routes, your data, your actual layout.", file: "app-shell.tsx", code: `import { StateFlipProvider } from "stateflip";\n\nexport function App({ children }) {\n  return (\n    <StateFlipProvider>\n      {children}\n    </StateFlipProvider>\n  );\n}` },
  { title: "Name the component.", label: "02 — Register", body: "Pass your existing loading, error, and data into useUIState. Keep your rendering logic. Let the overlay change the inputs.", file: "UserList.tsx", code: `const ui = useUIState("UserList", {\n  loading: query.isLoading,\n  error: query.error,\n  data: query.data,\n});\n\nif (ui.loading) return <Skeleton />;\nif (ui.empty) return <Empty />;\nif (ui.error) return <ErrorMessage />;\nreturn <List users={query.data} />;` },
  { title: "Flip the state.", label: "03 — Inspect", body: "Open the overlay. Choose a component or the whole page. See the state in context, then send someone the exact same view.", file: "Your app, still your app", code: "" },
];
export function CodeSection() {
  const [active, setActive] = useState(0);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const flip = useStateFlip();
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    const observer = new IntersectionObserver(entries => {
      if (!desktop.matches) return;
      for (const entry of entries) if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.step));
    }, { rootMargin: "-25% 0px -40% 0px", threshold: 0 });
    steps.current.forEach(step => { if (step) observer.observe(step); });
    return () => observer.disconnect();
  }, []);
  function preview(index: number) {
    return index < 2 ? <CodeBlock code={STEPS[index].code} filename={STEPS[index].file} /> : <div className="shortcut-view">
      <StateGlyph state="partial" />
      <Shortcut />
      <p>All the states.<br />Already in your app.</p>
      <button className="button-primary" onClick={() => { flip.setCollapsed(false); flip.setOverlayOpen(true); }}>Open the Overlay <ArrowUpRight size={16} aria-hidden="true" /></button>
    </div>;
  }
  return <section className="section how-section" id="how-it-works" aria-labelledby="how-title">
    <div className="container">
      <div className="section-heading">
        <p className="mono">01 / The setup</p>
        <h2 id="how-title">Your app.<br />Every version of it.</h2>
        <p>Three small changes.<br />A different way to look at your UI.</p>
      </div>
      <div className="how-grid">

        <div className="sticky-viewer">
          <div className="viewer-index mono">
            <span>Implementation</span>
            <span>0{active + 1} / 03</span>
          </div>
          <div className="step-view" key={active}>
            {preview(active)}
          </div>
          <nav className="step-selector" aria-label="Setup steps">
            {STEPS.map((step, index) => <button
              key={step.label}
              aria-current={active === index ? "step" : undefined}
              onClick={() => { setActive(index); steps.current[index]?.scrollIntoView({ block: "center", behavior: "instant" }); }}>
              {String(index + 1).padStart(2, "0")}
              <span>
                {["Wrap", "Register", "Flip"][index]}
              </span>
            </button>)}
          </nav>
        </div>

        <div className="setup-steps">
          {STEPS.map((step, index) => <div key={step.label} className="setup-step" data-step={index} ref={node => { steps.current[index] = node; }}>
            <div className="mobile-step-preview">{preview(index)}</div>
            <span className="mono">
              {step.label}
            </span>
            <h3>
              {step.title}
            </h3>
            <p>
              {step.body}
            </p>
            <button
              className="text-link view-step-link"
              aria-label={`Show step ${index + 1}: ${step.title}`}
              onClick={() => setActive(index)}>View This Step <ArrowUpRight size={14} /></button>
            {index === 2 && <Link className="text-link" href="/docs">Read the Quickstart <ArrowUpRight size={14} /></Link>}
          </div>)}
        </div>

      </div>
    </div>
  </section>;
}
