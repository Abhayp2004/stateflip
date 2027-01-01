import { ArrowUp, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Landscape } from "./landscape";
import { Wordmark } from "./mark";
import { Support } from "./support";
import "./footer.css";

const repository = "https://github.com/Abhayp2004/stateflip";

const groups = [
  { title: "Explore", links: [
    ["Playground", "/playground"],
    ["UI states", "/#states"],
    ["Stress tests", "/#features"],
  ] },
  { title: "Learn", links: [
    ["Docs", "/docs"],
    ["Workflows", "/docs#workflows"],
    ["FAQ", "/#faq-title"],
  ] },
  { title: "Project", links: [
    ["GitHub", repository],
    ["npm", "https://www.npmjs.com/package/stateflip"],
    ["Issues", repository + "/issues"],
    ["Privacy", "/privacy"],
  ] },
] as const;

export function Footer() {
  return (
    <footer className="site-footer" id="footer">
      <div className="container footer-grid">
        <div className="footer-intro">
          <Link href="/" className="brand-link" aria-label="Back to StateFlip home"><Wordmark /></Link>
          <p>Test UI states and edge cases in your running React app.</p>
        </div>
        <nav aria-label="Footer">
          {groups.map(({ title, links }) => (
            <div key={title}>
              <h2 className="mono">{title}</h2>
              {links.map(([name, href]) => href.startsWith("https:") ? (
                <a key={href} href={href} target="_blank" rel="noopener noreferrer">
                  {name} <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              ) : (
                <Link key={href} href={href} prefetch={false}>{name}</Link>
              ))}
            </div>
          ))}
        </nav>
        <Support />
        <div className="footer-credits">
          <span>Built by <a href="https://x.com/abhxy03" target="_blank" rel="noopener noreferrer">Abhay Parekh</a></span>
          <a href={repository + "/blob/HEAD/LICENSE"} target="_blank" rel="noopener noreferrer">MIT license</a>
          <a href="#top">Back to top <ArrowUp size={15} aria-hidden="true" /></a>
        </div>
      </div>
      <Landscape />
    </footer>
  );
}
