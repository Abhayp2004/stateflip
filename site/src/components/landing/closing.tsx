import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { InstallCommand } from "@/components/site/install-command";
import { StateArt } from "./state-art";
import { RollingLabel } from "@/components/site/rolling-label";
export function Closing() {
  return <section className="closing-section container editorial-closing" aria-labelledby="closing-title">
    <div className="closing-top mono">
      <span>Ready when your app is.</span>
      <span>StateFlip / v0.1</span>
    </div>
    <div className="closing-title">
      <h2 id="closing-title">Built with care.<br /><em>Tested in context.</em></h2>
      <div className="closing-art"><StateArt state="partial" /><span className="mono">Every state deserves a little attention.</span></div>
    </div>
    <div className="closing-bottom">
      <p>You’ve seen the happy path.<br />Now see everything else.</p>
      <InstallCommand />
      <div className="closing-links">
        <Link className="text-link" href="/docs"><RollingLabel>Read the Docs</RollingLabel><ArrowUpRight size={18} aria-hidden="true" /></Link>
        <Link className="text-link" href="/playground"><RollingLabel>Open the Playground</RollingLabel><ArrowUpRight size={18} aria-hidden="true" /></Link>
      </div>
    </div>
  </section>;
}
