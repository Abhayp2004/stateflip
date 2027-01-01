import Link from "next/link";

// Server-rendered so crawlers that don't run scripts can read what the page does.
export function PlaygroundGuide() {
  return (
    <section className="lab-guide" aria-labelledby="lab-guide-title">
      <h2 id="lab-guide-title">What you can test here</h2>
      <div>
        <div>
          <h3>Component states</h3>
          <p>Put the user list, profile card or activity feed into a loading, empty, error, success or partial state. Choose Page to switch all three together, or Natural to hand a component back to its own data.</p>
        </div>
        <div>
          <h3>Page conditions</h3>
          <p>Flip the preview to right-to-left, swap in long text, or raise the font scale to 125% or 150%. Set the network to slow or fail to see how each component copes with a bad request.</p>
        </div>
        <div>
          <h3>Shareable links</h3>
          <p>Your selections are saved in the URL. Copy the link and anyone who opens it sees the same states and conditions. To use this in your own React app, follow the <Link href="/docs">StateFlip quickstart</Link>.</p>
        </div>
      </div>
    </section>
  );
}
