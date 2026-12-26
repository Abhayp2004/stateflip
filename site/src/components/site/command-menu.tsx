"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import {
  ArrowDown, ArrowUp, BookOpen, CircleHelp, CornerDownLeft, House, Layers,
  ListOrdered, PanelsTopLeft, Search, SlidersHorizontal, X,
} from "lucide-react";
import { SECTIONS } from "@/components/docs/sections";
import "./command-menu.css";

const DOC_TERMS: Record<string, string> = {
  install: "npm pnpm yarn bun setup quickstart",
  provider: "StateFlipProvider react setup",
  useuistate: "hook register component data",
  boundary: "wrapper fallback",
  toggles: "network rtl text font scale",
  share: "url uistate link copy",
  production: "build strip bundle vite webpack",
  shortcuts: "keys controls overlay ctrl shift u",
};

const PAGES = [
  { href: "/", label: "Home", icon: House, terms: "stateflip overview" },
  { href: "/playground", label: "Playground", icon: PanelsTopLeft, terms: "demo preview try" },
  { href: "/docs", label: "Documentation", icon: BookOpen, terms: "docs guide" },
  { href: "/#how-it-works", label: "How it works", icon: ListOrdered, terms: "setup steps" },
  { href: "/#states", label: "UI states", icon: Layers, terms: "loading empty error success partial" },
  { href: "/#features", label: "Features", icon: SlidersHorizontal, terms: "testing network layout data locale device" },
  { href: "/#faq-title", label: "FAQ", icon: CircleHelp, terms: "questions answers support" },
];

const DOCS = SECTIONS.map(({ id, icon, label }) => ({
  href: `/docs#${id}`, icon, label, terms: `docs ${id} ${DOC_TERMS[id] ?? ""}`,
}));

function SearchResults({ close }: { close: () => void }) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const selected = useRef<HTMLAnchorElement>(null);
  const words = query.trim().toLowerCase().split(/\s+/);
  const matches = ({ label, terms }: typeof PAGES[number]) =>
    words.every(word => (label + " " + terms).toLowerCase().includes(word));
  const pages = PAGES.filter(matches);
  const docs = DOCS.filter(matches);
  const count = pages.length + docs.length;

  function group(title: string, entries: typeof PAGES, offset: number) {
    if (!entries.length) return null;
    return (
      <div role="group" aria-label={title}>
        <div className="mono" aria-hidden="true">{title}</div>
        {entries.map(({ href, label, icon: Icon }, i) => {
          const active = index === i + offset;
          return (
            <Link key={href} href={href} id={`${listId}-${offset + i}`}
              role="option" aria-selected={active} tabIndex={-1}
              ref={active ? selected : null} onNavigate={close}
              onPointerMove={e => { if (e.pointerType === "mouse") setIndex(offset + i); }}>
              <Icon aria-hidden="true" size={16} />
              {label}
              {active && <CornerDownLeft aria-hidden="true" size={15} />}
            </Link>
          );
        })}
      </div>
    );
  }

  return (
    <>
      <div className="command-bar">
        <Search size={19} aria-hidden="true" />
        <input role="combobox" aria-label="Search pages and docs" placeholder="Search pages and docs…"
          aria-expanded="true" aria-autocomplete="list" aria-controls={listId}
          aria-activedescendant={count ? `${listId}-${index}` : undefined}
          autoComplete="off" spellCheck={false} value={query}
          onChange={event => {
            setQuery(event.target.value);
            setIndex(0);
            list.current?.scrollTo(0, 0);
          }}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing || !count) return;
            if (event.key === "Enter") {
              event.preventDefault();
              selected.current?.click();
            } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              const next = (index + (event.key === "ArrowDown" ? 1 : -1) + count) % count;
              setIndex(next);
              document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest", behavior: "instant" });
            }
          }} />
        <Dialog.Close aria-label="Close search" className="command-close">
          <X size={18} aria-hidden="true" />
        </Dialog.Close>
      </div>
      <div ref={list} id={listId} className="command-results" role="listbox" aria-label="Search results">
        {group("Pages", pages, 0)}
        {group("Documentation", docs, pages.length)}
      </div>
      {!count && <p role="status" className="command-empty">No results. Try “install” or “playground”.</p>}
      <div className="command-keys" aria-hidden="true">
        <ArrowUp size={13} /><ArrowDown size={13} /><span>Navigate</span>
        <CornerDownLeft size={13} /><span>Open</span>
        <kbd>Esc</kbd> Close
      </div>
    </>
  );
}

const subscribe = () => () => {};

export function CommandMenu() {
  const [open, setOpen] = useState(false);
  const apple = useSyncExternalStore(subscribe,
    () => /Mac|iPhone|iPad/.test(navigator.platform), () => false);

  useEffect(() => {
    function toggle(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (!event.repeat) setOpen(value => !value);
      }
    }
    window.addEventListener("keydown", toggle);
    return () => window.removeEventListener("keydown", toggle);
  }, []);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="command-trigger" aria-label="Search site" aria-keyshortcuts="Control+K Meta+K">
        <Search size={17} aria-hidden="true" />
        <kbd aria-hidden="true">{apple ? "⌘ K" : "Ctrl K"}</kbd>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="command-shade" />
        <Dialog.Content className="command-dialog">
          <Dialog.Title className="sr-only">Search StateFlip</Dialog.Title>
          <Dialog.Description className="sr-only">Use the arrow keys to navigate and Enter to open a result.</Dialog.Description>
          <SearchResults close={() => setOpen(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
