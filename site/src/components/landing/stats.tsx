export function Stats() {
  return <section className="stats-section" aria-label="StateFlip at a glance">
    <div className="container stat-grid">
      {[{ value: "05", label: "States to put to the test" }, { value: "01", label: "Shortcut to see them all" }, { value: "0 B", label: "Overlay in production" }, { value: "03", label: "APIs. One small integration." }].map((stat, i) => <div className="stat" key={stat.value}>
        <span className="mono stat-index">0{i + 1}</span>
        <p className="stat-value">
          {stat.value}
        </p>
        <p className="mono">
          {stat.label}
        </p>
      </div>)}
    </div>
  </section>;
}
