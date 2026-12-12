const highlights = [
  {
    title: "Component control",
    detail: "Flip one component or the page.",
    drawing: <>
      <path d="m24 3 20 10-20 10L4 13z" fill="currentColor" fillOpacity=".2" />
      <path d="m13 18-9 5 20 10 20-10-9-5M13 28l-9 5 20 10 20-10-9-5" />
    </>,
  },
  {
    title: "Page conditions",
    detail: "Test slow networks, RTL and more.",
    drawing: <>
      <path d="M4 15 32 3l12 6v24L16 45 4 39zM4 15l12 6L44 9M16 21v24" />
      <path d="M22 24v12m8-15v12m8-15v12" />
      <path d="m19 29 6-2m2 4 6-2m2-8 6-2" strokeWidth="3" />
    </>,
  },
  {
    title: "Shareable links",
    detail: "Send the exact state in a URL.",
    drawing: <>
      <path d="M17 22v-4q0-6 6-9l10-5q9-4 9 5v7q0 6-6 9l-5 2.5M31 26v4q0 6-6 9l-10 5q-9 4-9-5v-7q0-6 6-9l5-2.5M16 34l16-20" />
    </>,
  },
  {
    title: "0 B in production",
    detail: "The overlay stays in development.",
    drawing: <>
      <path d="m24 3 19 10v21L24 45 5 34V13zm0 42V24L5 13m19 11 19-11" />
      <path d="m14 8 20 11v9l-4-1-3 5v-9L8 12" fill="currentColor" fillOpacity=".2" />
    </>,
  },
];

export function Stats() {
  return (
    <section className="stats-section" aria-label="StateFlip at a glance">
      <div className="container stat-grid">
        {highlights.map(({ title, detail, drawing }) => (
          <div className="stat" key={title}>
            <svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor"
              strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{drawing}</svg>
            <div>
              <h2>{title}</h2>
              <p>{detail}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
