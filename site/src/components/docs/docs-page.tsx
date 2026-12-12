"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CodeBlock } from "@/components/site/code-block";
import { InstallCommand } from "@/components/site/install-command";

const NAV = [
  { href: "#install", label: "Install" },
  { href: "#provider", label: "Provider" },
  { href: "#useuistate", label: "useUIState" },
  { href: "#boundary", label: "StateBoundary" },
  { href: "#toggles", label: "Global toggles" },
  { href: "#share", label: "Share links" },
  { href: "#production", label: "Production" },
  { href: "#shortcuts", label: "Shortcuts" },
];

const PROVIDER = `import { StateFlipProvider } from "stateflip";

export function App({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === "production") return children;
  return <StateFlipProvider>{children}</StateFlipProvider>;
}`;

const HOOK = `import { useUIState } from "stateflip";

export function UserList() {
  const query = useUsers();
  const ui = useUIState("UserList", {
    loading: query.isLoading,
    error: query.error,
    data: query.data,
  });

  if (ui.loading) return <Skeleton />;
  if (ui.empty) return <Empty />;
  if (ui.error) return <ErrorMessage error={ui.error} />;
  if (ui.partial) return <List users={query.data.slice(0, 2)} warning />;
  return <List users={query.data} />;
}`;

const BOUNDARY = `import { StateBoundary } from "stateflip";

export function PeoplePage() {
  return (
    <StateBoundary name="PeoplePage">
      <UserList />
      <InviteForm />
    </StateBoundary>
  );
}`;

const SHARE = `https://app.example/people?uistate=UserList:error,*:loading&rtl=1&long=1&scale=150&net=slow`;

export function DocsPage() {
  const [active, setActive] = useState("#install");
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) setActive(`#${entry.target.id}`);
    }, { rootMargin: "-15% 0px -65% 0px" });
    NAV.forEach(item => { const el = document.querySelector(item.href); if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, []);
  const toc = <nav className="docs-toc" aria-label="On this page">
    {NAV.map((item, index) => <a
      key={item.href}
      href={item.href}
      aria-current={active === item.href ? "location" : undefined}
      onClick={event => { setActive(item.href); event.currentTarget.closest("details")?.removeAttribute("open"); }}>
      <span>
        {String(index + 1).padStart(2, "0")}
      </span>
      {item.label}
    </a>)}
  </nav>;
  return (
    <main id="content" className="container docs-layout">

      <aside className="docs-sidebar">
        <p className="mono">The field guide / v0.1</p>
        {toc}
      </aside>

      <article className="prose-docs">

        <span className="mono">Documentation / Quickstart</span>

        <h1>A small change.<br />Every state.</h1>

        <p>Get the overlay on the page you already have. StateFlip works in your live React tree, with your components and your real layout.</p>

        <details className="docs-mobile-toc">
          <summary className="mono">On this page — 8 sections</summary>
          {toc}
        </details>

        <h2 id="install">Install</h2>

        <p>
          Add it as a dev dependency. The package is designed to disappear from
          production builds — keep it out of{" "}
          <code>dependencies</code>. Use <code>npm i -D stateflip</code> if
          you want the flag explicit.
        </p>

        <InstallCommand className="mb-6 max-w-md" />


        <h2 id="provider">Wrap the tree</h2>

        <p>
          Mount <code>StateFlipProvider</code> near the root of the app you
          actually run. The overlay renders into a Shadow DOM so your CSS
          cannot restyle it, and its CSS cannot leak into the page.
        </p>

        <CodeBlock code={PROVIDER} filename="app-shell.tsx" className="mb-6" />

        <p>
          Forced states persist in <code>localStorage</code> under{" "}
          <code>stateflip:v1</code>. Refresh keeps the last overlay
          configuration.
        </p>


        <h2 id="useuistate">useUIState</h2>

        <p>
          Name the view. Pass the natural loading, error, and data flags you
          already have. The hook returns the same shape, rewritten when the
          overlay is forcing a state.
        </p>

        <CodeBlock code={HOOK} filename="UserList.tsx" className="mb-6" />

        <p>
          The first argument is the id that appears in the overlay. Keep it
          stable. Reuse the same string in share links.
        </p>

        <ul>

          <li>
            <code>loading</code> — skeleton, spinner, or whatever you already
            render while waiting
          </li>

          <li>
            <code>empty</code> — the query succeeded and there is nothing to
            show
          </li>

          <li>
            <code>error</code> — a string you can put next to Retry
          </li>

          <li>
            <code>success</code> — the happy path
          </li>

          <li>
            <code>partial</code> — some records arrived; the rest did not
          </li>

        </ul>


        <table className="api-table">
          <caption className="sr-only">useUIState return values</caption>
          <thead>
            <tr>
              <th scope="col">Property</th>
              <th scope="col">Type</th>
              <th scope="col">Meaning</th>
            </tr>
          </thead>
          <tbody>
            {[["loading", "boolean", "Render the waiting state"], ["empty", "boolean", "Render an empty result"], ["error", "string | null", "An error message, or no error"], ["partial", "boolean", "Render incomplete data"]].map(([name, type, meaning]) => <tr key={name}>
              <th scope="row">
                <code>
                  {name}
                </code>
              </th>
              <td>
                <code>
                  {type}
                </code>
              </td>
              <td>
                {meaning}
              </td>
            </tr>)}
          </tbody>
        </table>

        <h2 id="boundary">StateBoundary</h2>

        <p>
          When you cannot thread the hook through a third-party tree, wrap it.
          The overlay can still force loading, empty, and error around the
          children. Prefer <code>useUIState</code> when you own the render.
        </p>

        <CodeBlock code={BOUNDARY} filename="PeoplePage.tsx" className="mb-6" />


        <h2 id="toggles">Global toggles</h2>

        <p>These apply to the whole page, independent of per-component state.</p>

        <ul>

          <li>
            <strong>Right to left</strong> — sets <code>dir=&quot;rtl&quot;</code> on
            the demo root. Use it to catch mirrored layout bugs.
          </li>

          <li>
            <strong>Long text</strong> — pseudo-localization padding. Names and
            labels grow the way a German or Finnish string will.
          </li>

          <li>
            <strong>Font scale</strong> — 125% and 150%. The layout you never
            checked at the system setting.
          </li>

          <li>
            <strong>Fetch</strong> — <code>slow</code> holds the loading state
            for 1.8s. <code>fail</code> turns natural success into error.
          </li>

        </ul>


        <h2 id="share">Share links</h2>

        <p>
          Copy share link writes the current overlay into the query string.
          Anyone opening that URL gets the same forced states.
        </p>

        <CodeBlock code={SHARE} filename="Share URL" language="text" className="mb-6" />

        <p>
          <code>uistate</code> is a comma-separated list of{" "}
          <code>Name:state</code> pairs. <code>*</code> is the whole page.{" "}
          <code>rtl</code>, <code>long</code>, <code>scale</code>, and{" "}
          <code>net</code> carry the global toggles.
        </p>


        <h2 id="production">Production stripping</h2>

        <p>
          Ship the provider behind a{" "}
          <code>process.env.NODE_ENV</code> check, or rely on the package
          export map: production builds resolve to a no-op. The overlay, the
          shortcut, and the Shadow DOM host are not present in the customer
          bundle.
        </p>

        <p className="docs-callout">
          Do not dynamically import StateFlip in production to “be safe later.”
          Keep it a devDependency and let the bundler drop it.
        </p>


        <h2 id="shortcuts">Keyboard</h2>

        <ul>

          <li>
            <code>Ctrl+Shift+U</code> — open or close the overlay. The same
            chord on macOS with Control or Meta.
          </li>

          <li>
            Overlay search is a normal text field. Type to filter the
            component list.
          </li>

          <li>Focus the panel’s move handle and use arrow keys to nudge it. Hold Shift for larger steps. Press Escape to close.</li>

          <li>
            Collapse returns a pill. Click the pill, or press the shortcut
            again, to restore the panel.
          </li>

        </ul>

        <p>
          Ready to try it without installing? Open the{" "}
          <Link href="/playground">playground</Link>.
        </p>

      </article>

    </main>
  );
}
