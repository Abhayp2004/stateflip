"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowUpRight, Github, Menu, X } from "lucide-react";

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
            <Github size={17} aria-hidden="true" />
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
