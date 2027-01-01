"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";

const GITHUB_REPO = "https://github.com/Abhayp2004/stateflip";
import { Wordmark } from "./mark";
import { CommandMenu } from "./command-menu";
import { ThemeToggle } from "./theme-toggle";

const LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#features", label: "Features" },
  { href: "/docs", label: "Docs" },
  { href: "/playground", label: "Playground" },
  { href: "/#faq-title", label: "FAQ" },
];

/** lucide-react v1 removed brand icons, so the GitHub mark is inlined. */
function GithubIcon({ size }: { size: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" width={size} height={size}>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8" />
    </svg>
  );
}

export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const links = LINKS.map(({ href, label }) => (
    <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
      onClick={() => setOpen(false)}>
      {label}{href === "/playground" && <ArrowUpRight size={14} aria-hidden="true" />}
    </Link>
  ));

  return (
    <header className="site-header" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }} onKeyDown={event => {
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
          <a
            href={GITHUB_REPO}
            className="icon-button"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="StateFlip on GitHub (opens in new tab)"
          >
            <GithubIcon size={17} />
          </a>
          <CommandMenu />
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
        </nav>
      )}
    </header>
  );
}
