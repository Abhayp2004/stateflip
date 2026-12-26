import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { InstallCommand } from "@/components/site/install-command";

export function Closing() {
  return (
    <section className="finish" aria-labelledby="closing-title">
      <div className="container">
        <h2 id="closing-title">Try it in <em>your app.</em></h2>
        <div className="hero-actions">
          <Link href="/docs#install" className="button-primary metallic-action">
            Get started <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
          <InstallCommand />
        </div>
      </div>
    </section>
  );
}
