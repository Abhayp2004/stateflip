"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, ArrowUpRight, ChevronDown, CodeXml, Link2, List } from "lucide-react";
import { SegmentedControl } from "@/components/interior/segmented-control";
import { CodeBlock } from "@/components/site/code-block";
import { InstallCommand } from "@/components/site/install-command";
import { Shortcut } from "@/components/site/shortcut";
import { SECTIONS } from "./sections";
import "./docs.css";

const COMMANDS = [
  { label: "npm", value: "npm i -D stateflip" },
  { label: "pnpm", value: "pnpm add -D stateflip" },
  { label: "yarn", value: "yarn add -D stateflip" },
  { label: "bun", value: "bun add -d stateflip" },
];

const PROVIDER = `"use client";

import { StateFlipProvider } from "stateflip";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return <StateFlipProvider>{children}</StateFlipProvider>;
}`;

const HOOK = `import { useUIState } from "stateflip";

export function UserList() {
  const query = useUsers();
  const { loading, error, data } = useUIState("UserList", {
    loading: query.isLoading,
    error: query.error,
    data: query.data,
  });

  if (loading) return <Skeleton />;
  if (error) return <ErrorMessage error={error} />;
  if (!data?.length) return <Empty />;
  return <List users={data} />;
}`;

const BOUNDARY = `import { StateBoundary } from "stateflip";

export function PeoplePage() {
  return (
    <StateBoundary
      id="PeoplePage"
      loading={<Skeleton />}
      empty={<Empty />}
      error={<ErrorMessage />}
    >
      <UserList />
      <InviteForm />
    </StateBoundary>
  );
}`;

const SHARE = "/playground?uistate=UserList:error,*:loading&rtl=1&long=1&scale=150&net=slow";

function SectionNav() {
  const [active, setActive] = useState<typeof SECTIONS[number]>(SECTIONS[0]);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const headings = SECTIONS.map(({ id }) => document.getElementById(id)!);
    function syncSection() {
      // Include the last heading even when the page ends before it can scroll to the top.
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const index = atEnd ? headings.length - 1 :
        headings.findLastIndex(heading => heading.getBoundingClientRect().top <= 160);
      setActive(SECTIONS[Math.max(index, 0)]);
    }
    syncSection();
    window.addEventListener("scroll", syncSection, { passive: true });
    window.addEventListener("resize", syncSection);
    return () => {
      window.removeEventListener("scroll", syncSection);
      window.removeEventListener("resize", syncSection);
    };
  }, []);

  return (
    <aside
      className="docs-sidebar"
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => {
        if (open && event.key === "Escape") {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <button
        className="docs-nav-toggle"
        type="button"
        ref={toggle}
        aria-controls="docs-nav"
        aria-expanded={open}
        onClick={() => setOpen(value => !value)}
      >
        <List size={17} aria-hidden="true" />
        On this page
        <span>{active.label}</span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      <nav id="docs-nav" className="docs-toc" aria-label="On this page" data-open={open}>
        <p className="mono">Getting started</p>
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <a
            key={id}
            href={`#${id}`}
            aria-current={active.id === id ? "location" : undefined}
            onClick={() => setOpen(false)}
          >
            <Icon size={16} strokeWidth={1.7} aria-hidden="true" />
            {label}
          </a>
        ))}
        <Link className="docs-playground" href="/playground">
          <CodeXml size={16} aria-hidden="true" />
          Open playground
          <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </nav>
    </aside>
  );
}

function Heading({ id }: { id: typeof SECTIONS[number]["id"] }) {
  const { label } = SECTIONS.find(section => section.id === id)!;
  return (
    <h2 id={id} tabIndex={-1}>
      <a href={`#${id}`}>
        {label}
        <Link2 size={17} aria-hidden="true" />
      </a>
    </h2>
  );
}

function Installer() {
  const [command, setCommand] = useState(COMMANDS[0].value);
  return (
    <div className="docs-installer">
      <SegmentedControl
        label="Package manager"
        value={command}
        options={COMMANDS}
        onValueChange={setCommand}
      />
      <InstallCommand command={command} />
    </div>
  );
}

export function DocsPage() {
  return (
    <main id="content" className="container docs-layout">
      <SectionNav />
      <article className="prose-docs">
        <header>
          <span className="mono">Documentation</span>
          <h1>Quickstart</h1>
          <p>
            Test loading, empty, error and partial states in your own React app.
            Wrap the app once, then choose which components to control.
          </p>
        </header>

        <Heading id="install" />
        <p>Install StateFlip as a development dependency in a React 18 or 19 project.</p>
        <Installer />

        <Heading id="provider" />
        <p>
          Wrap your app with <code>StateFlipProvider</code> near the root. The overlay
          uses Shadow DOM to keep its styles separate from yours.
        </p>
        <CodeBlock code={PROVIDER} filename="providers.tsx" />
        <p>
          By default, StateFlip saves overrides in <code>localStorage</code> under{" "}
          <code>stateflip:v1</code> so they survive refreshes. Set <code>persist={"{false}"}</code>{" "}
          to disable storage and share link loading.
        </p>

        <Heading id="useuistate" />
        <p>
          Pass a stable component ID and your query values to <code>useUIState</code>.
          Render from the returned values so the overlay can change what you see.
        </p>
        <CodeBlock code={HOOK} filename="UserList.tsx" />
        <p>
          Press <Shortcut /> and choose <code>UserList</code>. Instances with the
          same ID switch together. Share links use this ID too.
        </p>
        <table className="api-table">
          <caption className="sr-only">How useUIState changes query values</caption>
          <thead>
            <tr>
              <th scope="col">State</th>
              <th scope="col">What the component receives</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Loading</th>
              <td><code>loading</code> is true, <code>data</code> is undefined and the error clears.</td>
            </tr>
            <tr>
              <th scope="row">Empty</th>
              <td>An empty value matching the data shape, such as <code>[]</code> for a list.</td>
            </tr>
            <tr>
              <th scope="row">Error</th>
              <td>The original error or a generated <code>Error</code>. Loading stops.</td>
            </tr>
            <tr>
              <th scope="row">Partial</th>
              <td>The first list item or the first key of an object.</td>
            </tr>
            <tr>
              <th scope="row">Real</th>
              <td>Your original values. Select this to clear a forced state.</td>
            </tr>
          </tbody>
        </table>

        <p>Use the third argument to <code>useUIState</code> to limit the available states
          with <code>states</code> or supply custom empty, partial and error values
          through <code>mocks</code>. Instances with the same ID switch together.</p>

        <Heading id="boundary" />
        <p>
          To test a component you can’t edit, wrap it in <code>StateBoundary</code>.
          The overlay offers the fallbacks you provide. Selecting one temporarily
          replaces the children.
        </p>
        <CodeBlock code={BOUNDARY} filename="PeoplePage.tsx" />

        <Heading id="toggles" />
        <p>Combine a component state with page conditions to see how the layout holds up.</p>
        <dl>
          <div><dt>Right to left</dt><dd>Sets <code>dir=&quot;rtl&quot;</code> on the document to reveal alignment issues.</dd></div>
          <div><dt>Long text</dt><dd>Extends visible text by about 40% to simulate longer translations.</dd></div>
          <div><dt>Font scale</dt><dd>Increases the root font size to 125% or 150%.</dd></div>
          <div><dt>Network</dt><dd>Delays new fetch and XHR requests by three seconds by default, or makes them fail.</dd></div>
        </dl>

        <dl>
          <div><dt>URL rules</dt><dd>Match an endpoint by substring or wildcard. Simulate delays, HTTP 500, timeouts, empty bodies or malformed JSON.</dd></div>
          <div><dt>Data stress</dt><dd>Try zero, one or 1,000 rows, null fields, emoji and unbroken words. A component override takes priority.</dd></div>
          <div><dt>Layout</dt><dd>Try 390, 768 or 1,280 pixel widths, which also drive your <code>@media</code> width rules and <code>matchMedia</code> so breakpoints apply. Zoom up to 200% and outline clipped text. The edge-case matrix also reports text that spills outside its box.</dd></div>
          <div><dt>Preferences</dt><dd>Simulate dark mode, high contrast, reduced motion and forced colors.</dd></div>
          <div><dt>Locale</dt><dd>Preview default number and date formats for English, German, Japanese or Arabic. Explicit locale arguments stay intact.</dd></div>
          <div><dt>Device</dt><dd>Simulate main-thread stalls and time skeletons. The panel flags samples shorter than 100 ms or longer than three seconds.</dd></div>
        </dl>

        <Heading id="workflows" />
        <p>The website overlay lets you save and replay demo scenarios. Install StateFlip in your development app to run the full set of checks against your own components.</p>
        <dl>
          <div><dt>Scenarios</dt><dd>Combine overrides and modifiers, then save the combination by name. Replay it later or replace it by saving under the same name. The browser stores up to 50 scenarios.</dd></div>
          <div><dt>Accessibility</dt><dd>Force a state and run the accessibility check. Review focus order and keyboard traps. Install the optional <code>axe-core</code> peer for contrast, label and ARIA checks. Focus an issue to locate it on the page.</dd></div>
          <div><dt>Reactions</dt><dd>Wrap a region in <code>StateBoundary</code> or add <code>data-stateflip-id</code> with the registered ID. Probe a state to compare its markup with the real view. Green outlines show changes and dashed red outlines show unchanged markup.</dd></div>
          <div><dt>Coverage</dt><dd>Run the report to probe each offered state. Review ignored empty and error states separately from unmeasured components. Copy the Markdown table into a pull request.</dd></div>
          <div><dt>Test exports</dt><dd>Export the current view or a saved scenario as a Playwright test, Cypress test or Storybook story. Run tests against a development server with the provider enabled.</dd></div>
        </dl>
        <p>Probes temporarily change component states and restore them afterward. Keyboard checks briefly move focus.</p>

        <Heading id="matrix" />
        <p>
          Run one sweep to see every component in every state under each condition
          below. Each cell reports clipped layout; the dark mode column also runs an
          axe contrast check. Choose a cell to apply that combination to the page.
        </p>
        <dl>
          <div><dt>RTL</dt><dd>Sets <code>dir=&quot;rtl&quot;</code>, revealing hardcoded left and right spacing.</dd></div>
          <div><dt>150% font</dt><dd>Catches fixed heights and single-line text that clips.</dd></div>
          <div><dt>Mobile</dt><dd>Constrains the page to 390 pixels.</dd></div>
          <div><dt>Long text</dt><dd>Extends text about 40%, catching truncation.</dd></div>
          <div><dt>Dark mode</dt><dd>Applies your dark styles and checks contrast.</dd></div>
        </dl>
        <p>
          Components need a <code>data-stateflip-id</code> element to be measured, which{" "}
          <code>StateBoundary</code> adds for you. A component without one is listed as
          not measured rather than counted as clean. Copy the report for a pull request,
          or copy a single cell&apos;s link to send a teammate straight to the broken view.
        </p>

        <Heading id="share" />
        <p>
          Choose <strong>Copy share link</strong> in the overlay to save your overrides and
          modifiers in the <code>uistate</code> query parameter. On a page with StateFlip
          enabled, the link takes priority over saved settings.
        </p>
        <p>
          On <code>localhost</code>, this copies a path instead of a full URL, since your
          dev server&apos;s port is yours alone and an absolute <code>localhost</code> link
          would be dead for a teammate on a different port. Paste it after their own dev
          URL. Anywhere else, including a LAN address a teammate can actually open, you
          get the absolute URL as usual.
        </p>
        <p>
          The playground uses a readable version. Each <code>Name:state</code> pair
          targets a component, and <code>*</code> sets the page default. The other
          parameters set direction, text length, font scale and network speed.
        </p>
        <CodeBlock code={SHARE} filename="Playground URL" language="text" className="docs-url" />
        <Link className="docs-action" href={SHARE}>
          Try this state in the playground <ArrowUpRight size={16} aria-hidden="true" />
        </Link>

        <Heading id="production" />
        <p>
          When <code>NODE_ENV</code> is <code>production</code>, the provider renders
          only its children. The overlay, keyboard listeners and network patches stay off.
        </p>
        <p className="docs-callout">
          To remove the remaining runtime code, alias <code>stateflip</code> to{" "}
          <code>stateflip/noop</code> in your production build.
        </p>

        <p>Use <code>stateflip/vite</code> or <code>stateflip/next</code> to configure the production alias.
          The providers in <code>stateflip/next-app</code> and <code>stateflip/react-router</code> clear reports on route changes.
          For Storybook, register <code>withStateFlip</code> from <code>stateflip/storybook</code> as a decorator.</p>

        <Heading id="shortcuts" />
        <p>
          Type in the overlay search box to filter components. To reposition the
          panel, focus its move handle first.
        </p>
        <dl className="docs-keys">
          <div><dt><Shortcut /></dt><dd>Open or close the panel.</dd></div>
          <div><dt>Arrow keys</dt><dd>Move the panel. Hold <kbd>Shift</kbd> for larger steps.</dd></div>
          <div><dt><kbd>Home</kbd></dt><dd>Return the panel to its original position.</dd></div>
          <div><dt><kbd>Esc</kbd></dt><dd>Close the panel. Click the active overrides badge to reopen it.</dd></div>
        </dl>
        <footer>
          <Link className="docs-action" href="/playground">
            Open playground <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
          <a className="docs-action" href="#content">
            Back to top <ArrowUp size={15} aria-hidden="true" />
          </a>
        </footer>
      </article>
    </main>
  );
}
