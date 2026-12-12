import Link from "next/link";
import { Wordmark } from "./mark";
export function Footer() {
  return <footer className="site-footer">
    <div className="container footer-grid">
      <Wordmark />
      <p className="mono">A React dev tool by Abhay Parekh.</p>
      <div className="footer-links">
        <Link href="/docs">Docs</Link>
        <a href="https://github.com/abhayparekh/stateflip" target="_blank" rel="noreferrer">GitHub ↗</a>
        <span className="mono" translate="no">v0.1 / MIT</span>
      </div>
    </div>
  </footer>;
}
