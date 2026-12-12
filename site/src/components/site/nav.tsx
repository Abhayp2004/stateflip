"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Wordmark } from "./mark";
import { ThemeToggle } from "./theme-toggle";

const LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/docs", label: "Docs" },
  { href: "/playground", label: "Playground" },
  { href: "/#faq-title", label: "FAQ" },
];

function RepositoryLink() {
  return (
    <a className="repo-link" href="https://github.com/Abhayp2004/stateflip" target="_blank" rel="noreferrer">
      <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
        <path d="M12 .7a11.6 11.6 0 0 0-3.67 22.6c.58.1.79-.25.79-.56v-2.16c-3.23.7-3.9-1.37-3.9-1.37-.53-1.35-1.29-1.7-1.29-1.7-1.05-.73.08-.71.08-.71 1.17.08 1.78 1.2 1.78 1.2 1.04 1.77 2.72 1.26 3.38.96.1-.75.41-1.26.74-1.55-2.58-.29-5.29-1.28-5.29-5.73 0-1.27.45-2.3 1.2-3.12-.12-.3-.52-1.48.12-3.08 0 0 .98-.32 3.2 1.18a11.1 11.1 0 0 1 5.82 0c2.22-1.5 3.2-1.18 3.2-1.18.64 1.6.24 2.78.12 3.08.75.82 1.2 1.85 1.2 3.12 0 4.46-2.72 5.43-5.3 5.72.41.36.78 1.06.78 2.14v3.2c0 .31.21.67.8.56A11.6 11.6 0 0 0 12 .7Z" />
      </svg>
      GitHub <ArrowUpRight size={14} aria-hidden="true" />
    </a>
  );
}

export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const links = LINKS.map(({ href, label }) => (
    <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
      onClick={() => setOpen(false)}>
      {label}
    </Link>
  ));

  return (
    <header className="site-header" onKeyDown={event => {
      if (open && event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
      <a href="#content" className="skip-link">Skip to content</a>
      <div className="container nav-layout">
        <Link href="/" className="brand-link" aria-label="StateFlip home" onClick={() => setOpen(false)}>
          <Wordmark />
        </Link>
        <nav className="desktop-dock" aria-label="Primary">{links}</nav>
        <div className="nav-actions">
          <RepositoryLink />
          <ThemeToggle />
          <button ref={trigger} className="icon-button menu-toggle" type="button"
            aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}
            aria-controls="mobile-nav" onClick={() => setOpen(!open)}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" className="mobile-menu container" aria-label="Mobile">
          {links}
          <RepositoryLink />
        </nav>
      )}
    </header>
  );
}
