"use client";
import { useEffect, useRef, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { SegmentedControl } from "@/components/interior/segmented-control";

type Action = "delay" | "500" | "timeout" | "empty" | "malformed";
type Stress = "zero" | "one" | "thousand" | "nulls" | "emoji" | "longWords";
type Viewport = "mobile" | "tablet" | "desktop";
type Locale = "en-US" | "de-DE" | "ja-JP" | "ar-EG";

const REQUESTS = [
  { via: "fetch", url: "/api/users" },
  { via: "XHR", url: "/api/cart" },
  { via: "fetch", url: "/api/stats" },
];
const PATTERNS = ["/api/users", "/api/*", "*/stats"];
const RESULT: Record<Action, { status: string; tone: string }> = {
  delay: { status: "200 · +3 s", tone: "partial" },
  "500": { status: "500", tone: "error" },
  timeout: { status: "timed out", tone: "error" },
  empty: { status: "200 · empty", tone: "partial" },
  malformed: { status: "200 · {", tone: "error" },
};

/** Mirrors `urlMatches` in the package (src/modifiers/network.ts): `*` is a wildcard, and
 *  the pattern is matched anywhere in the URL rather than anchored to both ends. */
function matches(pattern: string, url: string) {
  const raw = pattern.trim();
  if (!raw) return false;
  if (raw === "*") return true;
  if (!raw.includes("*")) return url.includes(raw);
  const source = raw.split("*").map(p => p.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*");
  return new RegExp(source).test(url);
}

const PEOPLE = [{ name: "Ada Lovelace", role: "Engineer" }, { name: "Grace Hopper", role: "Admiral" }, { name: "Alan Turing", role: "Researcher" }];
const LONG_WORD = "Supercalifragilisticexpialidocious";

function stressed(mode: Stress) {
  switch (mode) {
    case "zero": return [];
    case "one": return PEOPLE.slice(0, 1);
    case "thousand": return PEOPLE;
    case "nulls": return PEOPLE.map(() => ({ name: null, role: null }));
    case "emoji": return PEOPLE.map(p => ({ name: `${p.name} 😀`, role: `${p.role} 🚀` }));
    case "longWords": return PEOPLE.map(p => ({ name: p.name.replace(/\S+/g, LONG_WORD), role: p.role }));
  }
}

function germanExpand(text: string) {
  const words = text.split(" ").map(w => `${w}en`).join(" ");
  const target = Math.ceil(text.length * 1.3);
  return words.length >= target ? words : words + "ung".repeat(Math.ceil((target - words.length) / 3));
}

const SAMPLE_DATE = new Date(Date.UTC(2026, 2, 14, 9, 30));

export function NetworkCell() {
  const [pattern, setPattern] = useState(PATTERNS[0]);
  const [action, setAction] = useState<Action>("500");
  return <article className="feature-cell deeper-network">
    <h3>Network by URL</h3>
    <p>Change matching fetch and XHR requests while other endpoints respond normally.</p>
    <div className="toggle-lab">
      <div className="toggle-lab-controls">
        <span className="mono">Pattern</span>
        <SegmentedControl label="URL pattern" value={pattern} onValueChange={setPattern} options={PATTERNS.map(p => ({ value: p, label: p }))} />
        <span className="mono">Response</span>
        <SegmentedControl
          label="Forced response"
          value={action}
          onValueChange={v => setAction(v as Action)}
          options={[{ value: "delay", label: "Delay" }, { value: "500", label: "500" }, { value: "timeout", label: "Timeout" }, { value: "empty", label: "Empty" }, { value: "malformed", label: "Bad JSON" }]} />
      </div>
      <ol className="request-log" aria-live="polite" aria-label="Request log">
        {REQUESTS.map(req => {
          const hit = matches(pattern, req.url);
          const result = hit ? RESULT[action] : { status: "200", tone: "success" };
          return <li key={req.url} data-hit={hit}>
            <span className="mono">{req.via}</span>
            <code>GET {req.url}</code>
            <span className="request-status" data-tone={result.tone}>{result.status}</span>
          </li>;
        })}
        <li className="request-note mono">Matching rule wins over global network mode</li>
      </ol>
    </div>
  </article>;
}

export function DataCell() {
  const [mode, setMode] = useState<Stress>("thousand");
  const rows = stressed(mode);
  const count = mode === "thousand" ? 1000 : rows.length;
  return <article className="feature-cell deeper-data">
    <h3>Data stress</h3>
    <p>Try different shapes of data from <code>useUIState</code>.</p>
    <SegmentedControl
      className="deeper-segments"
      label="Data stress"
      value={mode}
      onValueChange={v => setMode(v as Stress)}
      options={[{ value: "zero", label: "0" }, { value: "one", label: "1" }, { value: "thousand", label: "1k" }, { value: "nulls", label: "null" }, { value: "emoji", label: "Emoji" }, { value: "longWords", label: "Long" }]} />
    <div className="stress-preview" aria-live="polite">
      <span className="mono">{count} {count === 1 ? "item" : "items"}</span>
      {rows.length === 0 ? <p className="stress-empty">No teammates yet</p> : <ul>
        {rows.map((row, i) => <li key={i}>
          <span className="preview-avatar">{(row.name ?? "?").slice(0, 1)}</span>
          <span><strong>{row.name ?? "null"}</strong><small>{row.role ?? "null"}</small></span>
        </li>)}
        {mode === "thousand" && <li className="stress-more mono">+ 997 more rows</li>}
      </ul>}
    </div>
  </article>;
}

const VIEWPORT_WIDTH: Record<Viewport, number> = { mobile: 390, tablet: 768, desktop: 1280 };

export function LayoutCell() {
  const [viewport, setViewport] = useState<Viewport>("mobile");
  const [zoom, setZoom] = useState("1.5");
  const [overflow, setOverflow] = useState(true);
  const frame = viewport === "mobile" ? 34 : viewport === "tablet" ? 64 : 100;
  return <article className="feature-cell deeper-layout">
    <h3>Layout and zoom</h3>
    <p>Compare viewport sizes and highlight clipped text.</p>
    <div className="toggle-lab-controls deeper-inline">
      <SegmentedControl label="Viewport preset" value={viewport} onValueChange={v => setViewport(v as Viewport)} options={[{ value: "mobile", label: "Mobile" }, { value: "tablet", label: "Tablet" }, { value: "desktop", label: "Desktop" }]} />
      <SegmentedControl label="Zoom" value={zoom} onValueChange={setZoom} options={["1", "1.5", "2"].map(v => ({ value: v, label: `${Number(v) * 100}%` }))} />
      <label>Highlight overflow<Switch checked={overflow} onCheckedChange={setOverflow} aria-label="Highlight overflow and clipped text" /></label>
    </div>
    <div className="layout-stage" aria-hidden="true">
      <div className="layout-frame" style={{ width: `${frame}%`, fontSize: `${Number(zoom) * 11}px` }}>
        <span className="layout-width mono">{VIEWPORT_WIDTH[viewport]}px · {Number(zoom) * 100}%</span>
        <strong>Team dashboard</strong>
        <span className="layout-clip" data-flagged={overflow}>verylongunbrokenidentifier-0x9f3a2c-production-eu-west</span>
      </div>
    </div>
  </article>;
}

export function PreferencesCell() {
  const [dark, setDark] = useState(true);
  const [contrast, setContrast] = useState(false);
  const [motion, setMotion] = useState(false);
  const [forced, setForced] = useState(false);
  return <article className="feature-cell deeper-prefs">
    <h3>System preferences</h3>
    <p>Preview accessibility settings without changing them on your device.</p>
    <div className="toggle-lab">
      <div className="toggle-lab-controls">
        <label>Dark mode<Switch checked={dark} onCheckedChange={setDark} aria-label="Emulate dark mode" /></label>
        <label>High contrast<Switch checked={contrast} onCheckedChange={setContrast} aria-label="Emulate high contrast" /></label>
        <label>Reduced motion<Switch checked={motion} onCheckedChange={setMotion} aria-label="Emulate reduced motion" /></label>
        <label>Forced colors<Switch checked={forced} onCheckedChange={setForced} aria-label="Emulate forced colors" /></label>
      </div>
      <div className="prefs-preview" data-dark={dark} data-contrast={contrast} data-motion={motion ? "reduce" : "full"} data-forced={forced}>
        <span className="prefs-spinner" aria-hidden="true" />
        <strong>Weekly report</strong>
        <p>Ready to export</p>
        <span className="prefs-sample">Download</span>
        <code className="mono">matchMedia(&apos;(prefers-color-scheme: dark)&apos;).matches === {String(dark)}</code>
      </div>
    </div>
  </article>;
}

export function LocaleCell() {
  const [locale, setLocale] = useState<Locale>("de-DE");
  const [german, setGerman] = useState(false);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(SAMPLE_DATE);
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" }).format(1284.5);
  const big = new Intl.NumberFormat(locale).format(9876543.21);
  const label = german ? germanExpand("Save changes") : "Save changes";
  return <article className="feature-cell deeper-locale">
    <h3>Locale and formatting</h3>
    <p>See how dates, prices, and large numbers change across locales.</p>
    <SegmentedControl className="deeper-segments" label="Locale" value={locale} onValueChange={v => setLocale(v as Locale)} options={[{ value: "en-US", label: "en-US" }, { value: "de-DE", label: "de-DE" }, { value: "ja-JP", label: "ja-JP" }, { value: "ar-EG", label: "ar-EG" }]} />
    <dl className="locale-sheet" lang={locale} aria-live="polite">
      <div><dt className="mono">Date</dt><dd>{date}</dd></div>
      <div><dt className="mono">Price</dt><dd>{money}</dd></div>
      <div><dt className="mono">Number</dt><dd>{big}</dd></div>
    </dl>
    <div className="toggle-lab-controls deeper-inline">
      <label>German-length text<Switch checked={german} onCheckedChange={setGerman} aria-label="Expand text to German length" /></label>
    </div>
    <span className="locale-button">{label}</span>
  </article>;
}

const BASE_MS = 600;

export function DeviceCell() {
  const [cpu, setCpu] = useState("4");
  const [busy, setBusy] = useState(false);
  const [samples, setSamples] = useState<{ cpu: string; ms: number }[]>([]);
  const timer = useRef<number>(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  function run() {
    window.clearTimeout(timer.current);
    const ms = BASE_MS * Number(cpu);
    setBusy(true);
    timer.current = window.setTimeout(() => {
      setBusy(false);
      setSamples(list => [{ cpu, ms }, ...list].slice(0, 4));
    }, ms);
  }
  return <article className="feature-cell deeper-device">
    <h3>Slow devices</h3>
    <p>This preview simulates a 600 ms load at different speeds. Times above three seconds trigger a warning.</p>
    <div className="toggle-lab">
      <div className="toggle-lab-controls">
        <span className="mono">CPU throttle</span>
        <SegmentedControl label="CPU throttle" value={cpu} onValueChange={setCpu} options={["1", "4", "6"].map(v => ({ value: v, label: `${v}×` }))} />
        <button type="button" className="device-run" onClick={run} disabled={busy}>{busy ? "Loading…" : "Load dashboard"}</button>
      </div>
      <div className="device-preview">
        <div className="device-card" aria-busy={busy}>
          {busy ? <><span className="skeleton-bar" /><span className="skeleton-bar short" /></> : <><strong>Revenue</strong><span>€48,210</span></>}
        </div>
        <span className="mono">Skeleton timings</span>
        <ol className="device-timings" aria-live="polite">
          {samples.length === 0 ? <li className="mono">Press load to measure</li> : samples.map((s, i) => <li key={i} data-warn={s.ms > 3000}>
            <span>Stats · {s.cpu}×</span><span>{s.ms} ms{s.ms > 3000 ? " · too slow" : ""}</span>
          </li>)}
        </ol>
      </div>
    </div>
  </article>;
}
