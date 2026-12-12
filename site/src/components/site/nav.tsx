"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowUpRight, BookOpen, Command, Menu, X } from "lucide-react";
import { Wordmark } from "./mark";
import { ThemeToggle } from "./theme-toggle";
const LINKS = [{ href: "/docs", label: "Docs", icon: BookOpen }, { href: "/playground", label: "Playground", icon: Command }, { href: "https://github.com/abhayparekh/stateflip", label: "GitHub", icon: ArrowUpRight }];
export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return <header
    className="site-header"
    onKeyDown={e => { if (e.key === "Escape") { setOpen(false); trigger.current?.focus(); } }}>

    <a href="#content" className="skip-link">Skip to Content</a>

    <div className="container nav-layout">

      <Link href="/" className="brand-link" aria-label="StateFlip home">
        <Wordmark />
      </Link>

      <nav className="desktop-dock" aria-label="Primary">
        {LINKS.map(({ href, label, icon: Icon }) => <Link
          key={href}
          href={href}
          aria-current={path === href ? "page" : undefined}
          {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>
          <Icon size={14} aria-hidden="true" />
          <span>
            {label}
          </span>
        </Link>)}
        <span className="dock-divider" />
        <ThemeToggle />
      </nav>

      <span className="nav-note mono">Built for the in-between.</span>

      <div className="mobile-controls">
        <ThemeToggle />
        <button
          ref={trigger}
          className="icon-button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen(!open)}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

    </div>

    {open && <nav id="mobile-nav" className="mobile-menu container" aria-label="Mobile">
      {LINKS.map(({ href, label }) => <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={path === href ? "page" : undefined}>
        {label}
        <ArrowUpRight size={16} />
      </Link>)}
    </nav>}

  </header>;
}
