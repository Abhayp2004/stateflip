import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";

const questions = [
  ["Can I use StateFlip with Storybook?", "Yes. Storybook lets you develop components in isolation. StateFlip lets you see those same components on an actual route, alongside the rest of your app."],
  ["Do I need to rewrite my components?", "You can wrap a component in StateBoundary and supply fallback views. For finer control, pass your loading, error, and data values through useUIState and keep your existing rendering logic."],
  ["How do I get back to real data?", "Choose Real in the package overlay or Natural in this site’s playground. If you also set a page-wide state or changed a network setting, reset those too."],
  ["What’s in a share link?", "The link captures state overrides and page conditions. A teammate with access to the same app can open it with StateFlip enabled. They’ll see the same conditions applied to their own data."],
  ["Can the overlay change my CSS?", "The overlay uses a Shadow DOM to isolate its own styles. Your components keep their styling while you test changes such as larger text or right-to-left layouts."],
  ["What ships to production?", "Use the build plugin or alias stateflip to stateflip/noop to remove the overlay from your production bundle. The production guide explains how to strip the runtime."],
];

export function FAQ() {
  return (
    <section className="chapter" aria-labelledby="faq-title">
      <div className="container faq-layout">
        <div className="faq-intro">
          <p className="chapter-label mono">04 / FAQ</p>
          <h2 id="faq-title">Common <em>questions.</em></h2>
          <Link className="text-link" href="/docs">Browse the docs <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
        <div className="faq-list">
          {questions.map(([question, answer]) => (
            <details name="stateflip-faq" key={question}>
              <summary>{question}<Plus size={18} aria-hidden="true" /></summary>
              <div className="faq-answer"><p>{answer}</p></div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
