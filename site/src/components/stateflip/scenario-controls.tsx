"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useStateFlip } from "@/lib/stateflip/store";
import { decodeShare, encodeShare } from "@/lib/stateflip/share";

type Scenario = { name: string; query: string };
const key = "stateflip:site:scenarios:v1";

function readScenarios(): Scenario[] {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(stored) ? stored.filter(item =>
      typeof item?.name === "string" && typeof item.query === "string").slice(0, 50) : [];
  } catch {
    return [];
  }
}

export function ScenarioControls() {
  const flip = useStateFlip();
  const [items, setItems] = useState(readScenarios);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  function update(next: Scenario[], notice: string) {
    setItems(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setMessage(notice);
    } catch {
      setMessage("Storage unavailable. Changes last until you close the panel.");
    }
  }

  function replay(item: Scenario) {
    const state = decodeShare(item.query);
    flip.reset();
    if (state?.pageForced) flip.setPageForced(state.pageForced);
    if (state?.globals) flip.setGlobals(state.globals);
    for (const [id, value] of Object.entries(state?.forced ?? {})) flip.setForced(id, value);
    setMessage(`Applied ${item.name}.`);
  }

  return <details className="scenarios">
    <summary>Saved scenarios ({items.length})</summary>
    <form onSubmit={event => {
      event.preventDefault();
      const label = name.trim();
      if (!label) return;
      const rest = items.filter(item => item.name.toLowerCase() !== label.toLowerCase());
      if (rest.length >= 50) return setMessage("Delete a scenario before saving another.");
      update([{ name: label, query: encodeShare(flip.snapshot()) }, ...rest], `Saved ${label}.`);
      setName("");
    }}>
      <input aria-label="Scenario name" placeholder="Scenario name" maxLength={80}
        value={name} onChange={event => setName(event.target.value)} />
      <button type="submit" disabled={!name.trim()}>Save current</button>
    </form>
    <p role="status">{message}</p>
    {items.map(item => <div className="scenario-row" key={item.name}>
      <button onClick={() => replay(item)}>Replay {item.name}</button>
      <button aria-label={`Delete ${item.name}`} onClick={() =>
        update(items.filter(other => other !== item), `Deleted ${item.name}.`)}>
        <Trash2 size={15} aria-hidden="true" />
      </button>
    </div>)}
  </details>;
}
