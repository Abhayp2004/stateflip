import { Boxes, Link2, PackageCheck, SlidersHorizontal } from "lucide-react";

const highlights = [
  { icon: Boxes, title: "Component states", detail: "One component or a whole page." },
  { icon: SlidersHorizontal, title: "Stress tests", detail: "Slow requests, long text, RTL." },
  { icon: Link2, title: "Shareable links", detail: "Reopen the same conditions." },
  { icon: PackageCheck, title: "Development only", detail: "Strip the overlay at build time." },
];

export function Stats() {
  return (
    <section className="stats-section" aria-label="StateFlip at a glance">
      <div className="container stat-grid">
        {highlights.map(({ title, detail, icon: Icon }) => (
          <div className="stat" key={title}>
            <Icon strokeWidth={1.5} aria-hidden="true" />
            <div><h2>{title}</h2><p>{detail}</p></div>
          </div>
        ))}
      </div>
    </section>
  );
}
