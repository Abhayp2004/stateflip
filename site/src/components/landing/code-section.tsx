"use client";

import Link from "next/link";
import { Tabs } from "radix-ui";
import { ArrowUpRight, ChevronRight, Keyboard, Layers, CodeXml } from "lucide-react";
import { CodeBlock } from "@/components/site/code-block";
import { Shortcut } from "@/components/site/shortcut";
import { useStateFlip } from "@/lib/stateflip/store";

const steps = [
  {
    key: "wrap", title: "Wrap your app", icon: Layers,
    body: "Install stateflip as a dev dependency and add the provider at the root of your React tree.",
    filename: "main.tsx",
    code: `import { createRoot } from "react-dom/client";
import { StateFlipProvider } from "stateflip";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StateFlipProvider>
    <App />
  </StateFlipProvider>
);`,
  },
  {
    key: "connect", title: "Connect a component", icon: CodeXml,
    body: "Pass your existing query values to useUIState. Render with the values it returns.",
    filename: "UserList.tsx",
    code: `import { useUIState } from "stateflip";

function UserList() {
  const query = useUsers();
  const { loading, error, data } = useUIState("UserList", {
    loading: query.isLoading,
    error: query.error,
    data: query.data,
  });

  if (loading) return <Skeleton />;
  if (error) return <ErrorMessage />;
  if (!data?.length) return <Empty />;
  return <List users={data} />;
}`,
  },
  {
    key: "flip", title: "Switch states", icon: Keyboard,
    body: "Open the overlay, select UserList, and pick a state. Clear the override to restore your original data.",
  },
];

export function CodeSection() {
  const flip = useStateFlip();
  return (
    <section className="chapter setup" id="how-it-works" aria-labelledby="how-title">
      <div className="container">
        <div className="chapter-head">
          <div>
            <p className="chapter-label mono">02 / How it works</p>
            <h2 id="how-title">From install to <em>first flip.</em></h2>
          </div>
          <Link className="text-link" href="/docs#install">Read the quickstart <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
        <Tabs.Root defaultValue="wrap" orientation="vertical" className="setup-grid">
          <Tabs.List aria-label="Setup steps" className="setup-list">
            {steps.map(({ key, title, icon: Icon, body }) => (
              <Tabs.Trigger key={key} value={key}>
                <Icon size={20} aria-hidden="true" />
                <span>{title}<small>{body}</small></span>
                <ChevronRight size={16} aria-hidden="true" />
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          {steps.map(({ key, title, code, filename }) => (
            <Tabs.Content key={key} value={key} className="setup-example">
              {code ? <CodeBlock filename={filename} code={code} /> : (
                <div className="try-overlay">
                  <Shortcut interactive />
                  <h3>{title} on this page.</h3>
                  <button className="button-primary" type="button"
                    onClick={() => { flip.setCollapsed(false); flip.setOverlayOpen(true); }}>
                    Open overlay <ArrowUpRight size={16} aria-hidden="true" />
                  </button>
                </div>
              )}
            </Tabs.Content>
          ))}
        </Tabs.Root>
      </div>
    </section>
  );
}
