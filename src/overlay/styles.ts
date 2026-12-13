export const overlayCss = `
:host {
  all: initial;
  direction: ltr;
  unicode-bidi: isolate;
}
.sf {
  --sf-bg: #ffffff;
  --sf-surface: #f4f5f7;
  --sf-surface-hover: #eceef2;
  --sf-fg: #16181d;
  --sf-muted: #565d6b;
  --sf-border: #dfe2e8;
  --sf-accent: #4338ca;
  --sf-accent-fg: #ffffff;
  --sf-focus: #2563eb;
  --sf-warn: #fbbf24;
  --sf-warn-fg: #1c1400;
  --sf-shadow: 0 12px 32px rgba(15, 18, 25, 0.18), 0 2px 6px rgba(15, 18, 25, 0.08);
  font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  font-size: 13px;
  line-height: 1.4;
  color: var(--sf-fg);
  direction: ltr;
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
@media (prefers-color-scheme: dark) {
  .sf {
    --sf-bg: #17191e;
    --sf-surface: #22252c;
    --sf-surface-hover: #2b2f37;
    --sf-fg: #eceef2;
    --sf-muted: #a3aab7;
    --sf-border: #343843;
    --sf-accent: #a5b4fc;
    --sf-accent-fg: #11131a;
    --sf-focus: #93c5fd;
    --sf-shadow: 0 12px 32px rgba(0, 0, 0, 0.5), 0 2px 6px rgba(0, 0, 0, 0.3);
  }
}
.sf *, .sf *::before, .sf *::after { box-sizing: border-box; }
.sf :focus { outline: none; }
.sf :focus-visible { outline: 2px solid var(--sf-focus); outline-offset: 2px; }
.sr-only {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
}
button {
  font: inherit; color: inherit; background: none; border: 0; margin: 0; padding: 0; cursor: pointer;
}
button:disabled { cursor: not-allowed; opacity: 0.5; }

.panel {
  position: fixed;
  z-index: 2147483646;
  width: 340px;
  max-width: calc(100vw - 16px);
  max-height: min(72vh, 600px);
  display: flex;
  flex-direction: column;
  background: var(--sf-bg);
  border: 1px solid var(--sf-border);
  border-radius: 12px;
  box-shadow: var(--sf-shadow);
  overflow: hidden;
}
.header {
  display: flex; align-items: center; gap: 8px;
  padding: 8px 8px 8px 6px;
  border-bottom: 1px solid var(--sf-border);
  user-select: none;
}
.handle {
  width: 24px; height: 28px; border-radius: 6px; color: var(--sf-muted);
  cursor: grab; display: grid; place-items: center; touch-action: none;
}
.handle:hover { background: var(--sf-surface); }
.handle:active { cursor: grabbing; }
.title { font-weight: 650; font-size: 13px; letter-spacing: -0.01em; flex: 1; }
.count {
  min-width: 20px; height: 20px; padding: 0 6px; border-radius: 10px;
  display: inline-grid; place-items: center; font-size: 11px; font-weight: 700;
  background: var(--sf-surface); color: var(--sf-muted);
}
.count[data-active='true'] { background: var(--sf-warn); color: var(--sf-warn-fg); }
.icon-btn {
  width: 28px; height: 28px; border-radius: 6px; display: grid; place-items: center;
  color: var(--sf-muted); font-size: 18px; line-height: 1;
}
.icon-btn:hover { background: var(--sf-surface); color: var(--sf-fg); }

.body { overflow-y: auto; padding: 10px 12px 4px; flex: 1; }
.search {
  width: 100%; height: 32px; padding: 0 10px; border-radius: 8px;
  border: 1px solid var(--sf-border); background: var(--sf-surface); color: var(--sf-fg);
  font: inherit;
}
.search::placeholder { color: var(--sf-muted); }
.search:focus-visible { outline-offset: 0; }
.section { margin: 14px 0 10px; }
.section-title {
  display: flex; justify-content: space-between; align-items: baseline;
  margin: 0 0 6px; font-size: 11px; font-weight: 700; text-transform: uppercase;
  letter-spacing: 0.06em; color: var(--sf-muted);
}
.list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.comp {
  padding: 8px; border-radius: 8px; border: 1px solid var(--sf-border);
}
.comp[data-forced='true'] { border-color: var(--sf-accent); }
.comp-head { display: flex; align-items: center; gap: 6px; margin-bottom: 6px; min-width: 0; }
.comp-label { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.comp-id {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: var(--sf-muted);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.pill {
  margin-left: auto; font-size: 11px; color: var(--sf-muted); flex: none;
}
.hint { margin: 6px 0 0; color: var(--sf-muted); font-size: 12px; }
.hint button { text-decoration: underline; color: var(--sf-fg); }

.seg {
  display: flex; padding: 2px; gap: 2px; border-radius: 8px; background: var(--sf-surface);
}
.seg-opt { flex: 1; position: relative; display: flex; }
.seg-opt input {
  position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer;
}
.seg-opt span {
  flex: 1; text-align: center; padding: 4px 6px; border-radius: 6px; font-size: 12px;
  font-weight: 500; color: var(--sf-muted); white-space: nowrap;
}
.seg-opt input:hover + span { background: var(--sf-surface-hover); color: var(--sf-fg); }
.seg-opt input:checked + span { background: var(--sf-accent); color: var(--sf-accent-fg); font-weight: 600; }
.seg-opt input:focus-visible + span { outline: 2px solid var(--sf-focus); outline-offset: 1px; }

.row {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 6px 0;
}
.row + .row { border-top: 1px solid var(--sf-border); }
.row-label { display: flex; flex-direction: column; }
.row-label small { color: var(--sf-muted); font-size: 11px; }
.row .seg { flex: 0 0 180px; }
.select, .rule input, .rule select {
  font: inherit;
  font-size: 12px;
  height: 28px;
  border-radius: 6px;
  border: 1px solid var(--sf-border);
  background: var(--sf-surface);
  color: var(--sf-fg);
  min-width: 0;
}
.select { max-width: 180px; }
.rules { display: flex; flex-direction: column; gap: 6px; margin: 8px 0 4px; }
.rule { display: flex; gap: 4px; align-items: center; }
.rule input[type='text'], .rule input:not([type]) { flex: 1; width: 0; padding: 0 6px; }
.rule input[type='number'] { width: 64px; padding: 0 4px; }
.rule select { flex: 0 0 92px; }
.add {
  align-self: flex-start;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  color: var(--sf-accent);
  background: none;
  border: 0;
  padding: 2px 0;
  cursor: pointer;
}
.timings { list-style: none; margin: 4px 0 0; padding: 0; }
.timings li { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; padding: 2px 0; }
.timings .warn { color: #b45309; font-weight: 700; }
@media (prefers-color-scheme: dark) {
  .timings .warn { color: #fbbf24; }
}
.switch {
  appearance: none; -webkit-appearance: none; margin: 0; flex: none;
  width: 34px; height: 20px; border-radius: 10px; background: var(--sf-border);
  position: relative; cursor: pointer; transition: background 120ms;
}
.switch::after {
  content: ''; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px;
  border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.3); transition: transform 120ms;
}
.switch:checked { background: var(--sf-accent); }
.switch:checked::after { transform: translateX(14px); }
@media (prefers-color-scheme: dark) { .switch:checked::after { background: var(--sf-accent-fg); } }

.footer {
  display: flex; align-items: center; gap: 8px; padding: 8px 12px;
  border-top: 1px solid var(--sf-border);
}
.btn {
  height: 30px; padding: 0 12px; border-radius: 8px; font-weight: 600; font-size: 12px;
  border: 1px solid var(--sf-border); background: var(--sf-bg);
}
.btn:hover:not(:disabled) { background: var(--sf-surface); }
.btn-primary { background: var(--sf-accent); color: var(--sf-accent-fg); border-color: transparent; }
.btn-primary:hover:not(:disabled) { background: var(--sf-accent); filter: brightness(1.1); }
.share-fallback { display: flex; gap: 6px; padding: 0 12px 10px; }
.share-fallback .search { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; }
.status { margin-left: auto; color: var(--sf-muted); font-size: 12px; }
.empty { color: var(--sf-muted); margin: 4px 0; font-size: 12px; }
.kbd {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px;
  padding: 1px 4px; border: 1px solid var(--sf-border); border-radius: 4px;
}

.badge {
  position: fixed; right: 16px; bottom: 16px; z-index: 2147483646;
  display: inline-flex; align-items: center; gap: 6px;
  height: 28px; padding: 0 10px 0 8px; border-radius: 14px;
  background: var(--sf-bg); color: var(--sf-fg); border: 1px solid var(--sf-border);
  box-shadow: var(--sf-shadow); font-size: 12px; font-weight: 600;
}
.badge-dot {
  min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px;
  background: var(--sf-warn); color: var(--sf-warn-fg); display: inline-grid; place-items: center;
  font-size: 11px; font-weight: 700;
}
.highlight {
  position: fixed; z-index: 2147483645; pointer-events: none;
  border: 2px solid var(--sf-accent); border-radius: 4px;
  background: color-mix(in srgb, var(--sf-accent) 12%, transparent);
}
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 8px 0 4px; }
.btn-sm { height: 26px; padding: 0 9px; font-size: 11px; }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.rule input[type="text"] { flex: 1; min-width: 0; }
.issues { list-style: none; margin: 8px 0 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.issues li {
  padding: 6px 8px; border: 1px solid var(--sf-border); border-radius: 8px;
  font-size: 12px; display: flex; flex-direction: column; gap: 3px;
}
.issues li:focus-visible { outline: 2px solid var(--sf-accent); outline-offset: 1px; }
.issues code, .hint code {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px;
  color: var(--sf-muted); overflow-wrap: anywhere;
}
.chip {
  align-self: flex-start; padding: 1px 6px; border-radius: 8px; font-size: 11px; font-weight: 650;
  border: 1px solid var(--sf-border); background: var(--sf-surface);
}
.chip[data-impact="critical"], .chip[data-impact="serious"] {
  background: var(--sf-warn); color: var(--sf-warn-fg); border-color: transparent;
}
.coverage { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px; }
.coverage th, .coverage td { padding: 4px 6px; border-bottom: 1px solid var(--sf-border); text-align: center; }
.coverage th:first-child { text-align: left; font-weight: 600; }
.coverage td[data-reaction="ignores"] { color: var(--sf-warn); font-weight: 700; }
.coverage td[data-reaction="reacts"] { color: var(--sf-accent); font-weight: 700; }
.react-box {
  position: fixed; z-index: 2147483644; pointer-events: none; border-radius: 4px;
  border: 2px solid var(--sf-accent);
}
.react-box[data-kind="ignores"] { border: 2px dashed var(--sf-warn); }
.react-tag {
  position: absolute; top: -1px; left: -1px; max-width: 100%; padding: 1px 5px;
  font-size: 10px; font-weight: 650; border-radius: 0 0 4px 0; white-space: nowrap;
  overflow: hidden; text-overflow: ellipsis;
  background: var(--sf-accent); color: var(--sf-accent-fg);
}
.react-box[data-kind="ignores"] .react-tag { background: var(--sf-warn); color: var(--sf-warn-fg); }
.snippet {
  flex: 1; min-width: 0; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px;
  border: 1px solid var(--sf-border); border-radius: 8px; background: var(--sf-surface);
  color: var(--sf-fg); padding: 6px;
}
@media (prefers-reduced-motion: reduce) {
  .switch, .switch::after { transition: none; }
}
`;
