import Link from "next/link";
import { ArrowDown, ArrowUpRight, Check, Code2, MousePointer2, ScanLine } from "lucide-react";

export function Workflow() {
  return <section className="section workflow-section" aria-labelledby="workflow-title">
    <div className="container">
      <div className="section-heading"><p className="mono">05 / Stay in the flow</p><h2 id="workflow-title">Less setup.<br />More seeing.</h2><p>A shorter loop between<br />“what if?” and “there it is.”</p></div>
      <div className="workflow-grid">
        <article className="workflow-before"><span className="mono">The familiar detour</span><h3>Just to see an error.</h3><ol>{["Find the request", "Change the response", "Reload the page", "Check the UI", "Undo the changes"].map((step, i) => <li key={step}><span className="mono">0{i + 1}</span>{step}{i < 4 && <ArrowDown size={14} aria-hidden="true" />}</li>)}</ol></article>
        <article className="workflow-after"><span className="section-tag mono">The StateFlip loop</span><div className="workflow-route" aria-hidden="true"><span><Code2 /></span><i /><span><MousePointer2 /></span><i /><span><ScanLine /></span></div><h3>Choose a state.<br />You’re looking at it.</h3><p>Once your component is registered, flip its state from the overlay. Keep the layout, the context, and your train of thought.</p><div className="workflow-checks"><span><Check size={14} />Your actual component</span><span><Check size={14} />Your existing styles</span></div><Link className="text-link" href="/playground">Take it for a spin <ArrowUpRight size={16} aria-hidden="true" /></Link></article>
      </div>
    </div>
  </section>;
}
