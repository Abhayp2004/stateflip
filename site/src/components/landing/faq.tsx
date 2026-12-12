import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";

const QUESTIONS = [
  ["Is this a replacement for Storybook?", "StateFlip is for checking states inside your running app. Storybook is useful for developing and documenting isolated components. You can use both: one for the component library, the other for the full-page context."],
  ["Do I need to rewrite my components?", "Wrap your app in StateFlipProvider, then connect each component with useUIState. You keep your rendering logic and pass in the loading, error, and data values you already have. The overlay overrides those inputs while you develop."],
  ["Which states can I preview?", "Loading, empty, error, success, and partial data. Choose a single component or apply a page-wide state. Use Reset in the demo or Natural in the overlay to clear the component override."],
  ["Can I share a state with someone else?", "Yes. Copy a share link from the overlay. It encodes the forced states and page conditions in the URL, so someone with access to the same app can open that view."],
  ["Will the overlay affect my app’s styling?", "The overlay is isolated in Shadow DOM, so its styles stay separate from your app. Your components continue to use their own styles, which is the point: you see each state in its real context."],
];

export function FAQ() {
  return <section className="section faq-section" aria-labelledby="faq-title"><div className="container faq-layout"><div className="faq-intro"><span className="section-tag mono">A few good questions</span><h2 id="faq-title">Before you<br />flip the switch.</h2><p>The details, without the detour.</p><Link className="text-link" href="/docs">More in the docs <ArrowUpRight size={16} aria-hidden="true" /></Link></div><div className="faq-list">{QUESTIONS.map(([question, answer], index) => <details name="stateflip-faq" key={question}><summary><span className="mono">0{index + 1}</span><span>{question}</span><Plus size={18} aria-hidden="true" /></summary><div className="faq-answer"><p>{answer}</p></div></details>)}</div></div></section>;
}
