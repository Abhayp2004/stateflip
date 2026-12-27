export const overlayCss = `
:host {
  all: initial;
  direction: ltr;
  unicode-bidi: isolate;
  color-scheme: light;
}
.sf {
  --sf-bg: #F3F0E9;
  --sf-surface: #FBF9F4;
  --sf-surface-2: #ECE8DF;
  --sf-fg: #12110F;
  --sf-muted: #5F5B53;
  --sf-subtle: #6B665D;
  --sf-line: rgba(18, 17, 15, .10);
  --sf-line-strong: rgba(18, 17, 15, .22);
  --sf-signal: #FF4D14;
  --sf-signal-ink: #B93005;
  --sf-signal-fg: #0A0A09;
  --sf-error: #B33124;
  --sf-success: #276B4B;
  --sf-partial: #73602D;
  --sf-shadow: 0 16px 64px rgba(18, 17, 15, .12);
  --sf-ease: cubic-bezier(.23, 1, .32, 1);
  --sf-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  --sf-mono: ui-monospace, 'SFMono-Regular', 'Cascadia Mono', 'Segoe UI Mono', Menlo, Monaco, Consolas, monospace;
  font-family: var(--sf-sans);
  font-size: 12px;
  line-height: 1.45;
  color: var(--sf-fg);
  direction: ltr;
  text-align: left;
  -webkit-font-smoothing: antialiased;
  font-variant-numeric: tabular-nums;
}
@media (prefers-color-scheme: dark) {
  :host { color-scheme: dark; }
  .sf {
    --sf-bg: #0A0A09;
    --sf-surface: #101010;
    --sf-surface-2: #171715;
    --sf-fg: #EDEAE3;
    --sf-muted: #9A968D;
    --sf-subtle: #8F8B82;
    --sf-line: rgba(237, 234, 227, .09);
    --sf-line-strong: rgba(237, 234, 227, .18);
    --sf-signal: #FF4D14;
    --sf-signal-ink: #FF693B;
    --sf-signal-fg: #0A0A09;
    --sf-error: #FF897D;
    --sf-success: #7DD3A8;
    --sf-partial: #C2AD7B;
    --sf-shadow: 0 16px 64px rgba(0, 0, 0, .3);
  }
}
.sf *, .sf *::before, .sf *::after { box-sizing: border-box; }
.sf :focus { outline: none; }
.sf :focus-visible { outline: 2px solid var(--sf-signal-ink); outline-offset: 2px; }
.sf ::selection { background: var(--sf-signal); color: var(--sf-signal-fg); }
.sr-only {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
}
button {
  font: inherit; color: inherit; background: none; border: 0; margin: 0; padding: 0;
  cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent;
  transition: transform 150ms var(--sf-ease), opacity 150ms var(--sf-ease), background 150ms var(--sf-ease), color 150ms var(--sf-ease);
}
button:active:not(:disabled) { transform: scale(.97); }
button:disabled { cursor: not-allowed; opacity: .5; }

.panel {
  position: fixed;
  z-index: 2147483646;
  width: 380px;
  max-width: calc(100vw - 16px);
  max-height: min(calc(100dvh - 24px), 720px);
  display: flex;
  flex-direction: column;
  background: var(--sf-surface);
  color: var(--sf-fg);
  border: 0;
  border-radius: 10px;
  box-shadow: 0 0 0 1px var(--sf-line-strong), var(--sf-shadow);
  overflow: hidden;
  overscroll-behavior: contain;
}
.header {
  display: flex; align-items: center; gap: 4px;
  height: 48px; padding: 0 6px 0 4px; flex: none;
  border-bottom: 1px solid var(--sf-line);
  user-select: none;
}
.handle {
  width: 44px; height: 44px; border-radius: 2px; color: var(--sf-muted);
  cursor: grab; display: grid; place-items: center; touch-action: none; flex: none;
}
.handle:hover { background: var(--sf-surface-2); color: var(--sf-fg); }
.handle:active { cursor: grabbing; }
.brand {
  display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0;
}
.mark {
  width: 16px; height: 16px; color: var(--sf-signal); flex: none;
}
.mark svg { display: block; width: 100%; height: 100%; }
.title {
  font-family: var(--sf-mono); font-size: 12px; font-weight: 500;
  letter-spacing: -.02em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.count {
  min-width: 22px; height: 18px; padding: 0 6px; border-radius: 2px;
  display: inline-grid; place-items: center;
  font-family: var(--sf-mono); font-size: 10px; font-weight: 500;
  background: var(--sf-surface-2); color: var(--sf-muted);
}
.count[data-active='true'] {
  background: var(--sf-signal); color: var(--sf-signal-fg);
}
.icon-btn {
  width: 44px; height: 44px; border-radius: 2px; display: grid; place-items: center;
  color: var(--sf-muted); flex: none; font-size: 18px; line-height: 1;
}
.icon-btn:hover { background: var(--sf-surface-2); color: var(--sf-fg); }
.icon-btn svg { width: 14px; height: 14px; }
.rule .icon-btn, .share-fallback .icon-btn, .comp .icon-btn {
  width: 36px; height: 36px; font-size: 16px;
}

.body {
  overflow-y: auto; padding: 0; flex: 1; min-height: 0;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--sf-line-strong) transparent;
}
.search-wrap { position: relative; padding: 12px; }
.search-icon {
  pointer-events: none; position: absolute; top: 32px; left: 22px;
  width: 14px; height: 14px; color: var(--sf-muted); transform: translateY(-50%);
}
.search {
  width: 100%; min-height: 40px; height: 40px; padding: 0 10px 0 32px; border-radius: 2px;
  border: 1px solid var(--sf-line-strong); background: var(--sf-bg); color: var(--sf-fg);
  font-family: var(--sf-mono); font-size: 12px;
}
.search::placeholder { color: var(--sf-muted); }
.search:focus-visible { outline-offset: 0; border-color: var(--sf-signal-ink); }
.share-fallback .search { padding: 0 10px; font-size: 11px; }

.section { margin: 0; padding: 14px 12px 10px; border-top: 1px solid var(--sf-line); }
.section .section { padding-left: 0; padding-right: 0; }
.section-title {
  display: flex; justify-content: space-between; align-items: baseline;
  margin: 0 0 10px;
  font-family: var(--sf-mono); font-size: 10px; font-weight: 500;
  text-transform: uppercase; letter-spacing: .06em; color: var(--sf-muted);
  line-height: 1.6;
}
.list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.comp {
  padding: 8px 8px 10px; border-radius: 2px;
  border: 1px solid var(--sf-line);
  background: transparent;
}
.comp[data-forced='true'] {
  border-color: var(--sf-line-strong);
  background: var(--sf-bg);
  box-shadow: inset 2px 0 0 var(--sf-signal);
}
.comp-head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; min-width: 0; }
.comp-label {
  font-family: var(--sf-mono); font-size: 12px; font-weight: 500;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.comp-id {
  font-family: var(--sf-mono); font-size: 10px; color: var(--sf-muted);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.pill {
  margin-left: auto; font-family: var(--sf-mono); font-size: 10px;
  color: var(--sf-muted); flex: none;
}
.hint { margin: 8px 0 0; color: var(--sf-muted); font-size: 12px; line-height: 1.55; }
.hint button { text-decoration: underline; text-underline-offset: 3px; color: var(--sf-fg); }

.seg {
  display: grid;
  grid-template-columns: repeat(var(--segments, 3), minmax(0, 1fr));
  padding: 3px; gap: 2px; border-radius: 2px;
  border: 1px solid var(--sf-line-strong); background: var(--sf-surface-2);
}
.seg-opt { min-width: 0; position: relative; display: flex; }
.seg-opt input {
  position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer;
}
.seg-opt span {
  flex: 1; display: flex; align-items: center; justify-content: center; gap: 6px;
  text-align: center; min-height: 34px; padding: 4px 4px; border-radius: 2px;
  font-family: var(--sf-mono); font-size: 11px; letter-spacing: -.04em;
  font-weight: 500; color: var(--sf-muted); white-space: nowrap;
}
.seg-opt input:hover + span { background: var(--sf-surface); color: var(--sf-fg); }
.seg-opt input:checked + span {
  background: var(--sf-surface); color: var(--sf-fg);
  box-shadow: 0 0 0 1px var(--sf-line-strong);
}
.seg-opt input:checked + span::before {
  content: ''; display: inline-block; width: 4px; height: 4px;
  background: var(--sf-signal); flex: none;
}
.seg-opt input:focus-visible + span { outline: 2px solid var(--sf-signal-ink); outline-offset: 1px; }

.row {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  min-height: 44px; padding: 4px 0;
}
.row + .row { border-top: 1px solid var(--sf-line); }
.row-label { display: flex; flex-direction: column; font-size: 12px; }
.row-label small { color: var(--sf-muted); font-size: 11px; font-weight: 400; }
.row .seg { flex: 0 0 196px; }
.row-stack { flex-direction: column; align-items: stretch; gap: 8px; min-height: 0; padding: 8px 0; }
.row-stack .seg { flex: none; width: 100%; }
.select, .rule input, .rule select {
  font-family: var(--sf-mono);
  font-size: 11px;
  height: 36px;
  border-radius: 2px;
  border: 1px solid var(--sf-line-strong);
  background: var(--sf-bg);
  color: var(--sf-fg);
  min-width: 0;
  padding: 0 8px;
}
.select { max-width: 196px; }
.rules { display: flex; flex-direction: column; gap: 6px; margin: 4px 0 8px; }
.rule { display: flex; gap: 4px; align-items: center; }
.rule input[type='text'], .rule input:not([type]) { flex: 1; width: 0; padding: 0 8px; }
.rule input[type='number'] { width: 64px; padding: 0 6px; }
.rule select { flex: 0 0 96px; }
.add {
  align-self: flex-start;
  font-family: var(--sf-mono);
  font-size: 11px;
  font-weight: 500;
  color: var(--sf-signal-ink);
  background: none;
  border: 0;
  min-height: 36px;
  padding: 0 2px;
  cursor: pointer;
}
.add:hover { color: var(--sf-fg); }
.timings { list-style: none; margin: 4px 0 0; padding: 0; }
.timings li {
  display: flex; justify-content: space-between; gap: 8px;
  font-family: var(--sf-mono); font-size: 11px; padding: 6px 0;
  border-bottom: 1px solid var(--sf-line);
}
.timings .warn { color: var(--sf-partial); font-weight: 700; }

.switch {
  appearance: none; -webkit-appearance: none; margin: 0; flex: none;
  width: 48px; height: 44px; padding: 0 4px; border: 0; background: transparent;
  position: relative; display: inline-flex; align-items: center; cursor: pointer;
}
.switch::before {
  content: ''; position: absolute; width: 40px; height: 24px; border-radius: 12px;
  background: var(--sf-muted); transition: background 180ms var(--sf-ease);
}
.switch::after {
  content: ''; position: relative; width: 16px; height: 16px; border-radius: 50%;
  background: var(--sf-bg); transform: translateX(4px);
  transition: transform 180ms var(--sf-ease), background 180ms var(--sf-ease);
}
.switch:checked::before { background: var(--sf-signal); }
.switch:checked::after { transform: translateX(20px); background: var(--sf-signal-fg); }

.footer {
  display: flex; align-items: center; gap: 6px; padding: 8px 8px 8px 12px;
  border-top: 1px solid var(--sf-line); flex: none;
}
.btn {
  height: 36px; padding: 0 12px; border-radius: 2px; font-weight: 500; font-size: 12px;
  border: 1px solid var(--sf-line-strong); background: var(--sf-surface); color: var(--sf-fg);
  flex: none;
}
.btn:hover:not(:disabled) { background: var(--sf-surface-2); }
.footer .btn:not(.btn-primary) {
  font-family: var(--sf-mono); font-size: 11px; color: var(--sf-muted);
  border-color: transparent; background: transparent;
}
.footer .btn:not(.btn-primary):hover:not(:disabled) {
  background: var(--sf-surface-2); color: var(--sf-fg);
}
.btn-primary {
  background: var(--sf-signal); color: var(--sf-signal-fg); border-color: transparent;
  font-family: var(--sf-mono); font-size: 11px;
  display: inline-flex; align-items: center; gap: 6px;
}
.btn-primary:hover:not(:disabled) { filter: brightness(1.06); }
.btn-primary svg { width: 14px; height: 14px; }
.share-fallback { display: flex; gap: 6px; padding: 0 12px 12px; align-items: center; }
.share-fallback .search { font-family: var(--sf-mono); font-size: 11px; }
.status {
  margin-left: auto; color: var(--sf-muted);
  font-family: var(--sf-mono); font-size: 10px; letter-spacing: .02em;
  display: inline-flex; align-items: center; min-height: 20px; min-width: 0;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.status:not(:empty)::before {
  content: ''; display: inline-block; width: 5px; height: 5px;
  background: var(--sf-signal); margin-right: 8px; flex: none;
}
.empty {
  color: var(--sf-muted); margin: 8px 0; font-family: var(--sf-mono); font-size: 11px;
  text-align: center; padding: 16px 8px;
}
.kbd {
  font-family: var(--sf-mono); font-size: 10px; font-weight: 500;
  min-width: 20px; height: 20px; padding: 0 5px;
  border: 1px solid var(--sf-line-strong); border-radius: 2px;
  background: var(--sf-bg); color: var(--sf-fg);
  display: inline-flex; align-items: center; justify-content: center;
  box-shadow: 0 1px 0 var(--sf-line);
}
.shortcut { display: inline-flex; align-items: center; gap: 4px; margin-left: 4px; flex: none; }

.badge {
  position: fixed; right: 24px; bottom: 24px; z-index: 2147483646;
  display: inline-flex; align-items: center; gap: 8px;
  min-height: 44px; height: 44px; padding: 0 12px; border-radius: 6px;
  background: var(--sf-surface); color: var(--sf-fg);
  border: 0; box-shadow: 0 0 0 1px var(--sf-line-strong), var(--sf-shadow);
  font-family: var(--sf-mono); font-size: 11px; font-weight: 500;
}
.badge:hover { background: var(--sf-surface-2); }
.badge-sep { width: 1px; height: 12px; background: var(--sf-line-strong); flex: none; }
.badge-dot {
  min-width: 18px; height: 18px; padding: 0 6px; border-radius: 2px;
  background: var(--sf-signal); color: var(--sf-signal-fg);
  display: inline-grid; place-items: center;
  font-family: var(--sf-mono); font-size: 10px; font-weight: 500;
}
.highlight {
  position: fixed; z-index: 2147483645; pointer-events: none;
  border: 2px solid var(--sf-signal); border-radius: 2px;
  background: color-mix(in srgb, var(--sf-signal) 12%, transparent);
}
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 8px 0 4px; }
.btn-sm { height: 32px; padding: 0 10px; font-size: 11px; font-family: var(--sf-mono); }
.btn:disabled { opacity: .5; cursor: not-allowed; }
.rule input[type='text'] { flex: 1; min-width: 0; }
.issues { list-style: none; margin: 8px 0 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.issues li {
  padding: 8px 10px; border: 1px solid var(--sf-line); border-radius: 2px;
  font-size: 12px; display: flex; flex-direction: column; gap: 4px;
  background: var(--sf-bg);
}
.issues li:focus-visible { outline: 2px solid var(--sf-signal-ink); outline-offset: 1px; }
.issues code, .hint code {
  font-family: var(--sf-mono); font-size: 11px;
  color: var(--sf-muted); overflow-wrap: anywhere;
}
.chip {
  align-self: flex-start; padding: 2px 6px; border-radius: 2px;
  font-family: var(--sf-mono); font-size: 10px; font-weight: 500;
  border: 1px solid var(--sf-line-strong); background: var(--sf-surface-2); color: var(--sf-fg);
}
.chip[data-impact='critical'], .chip[data-impact='serious'] {
  background: var(--sf-signal); color: var(--sf-signal-fg); border-color: transparent;
}
.coverage { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 11px; }
.coverage th, .coverage td { padding: 8px 6px; border-bottom: 1px solid var(--sf-line); text-align: center; }
.coverage th {
  font-family: var(--sf-mono); font-size: 10px; font-weight: 500;
  text-transform: uppercase; letter-spacing: .06em; color: var(--sf-muted);
}
.coverage th:first-child { text-align: left; text-transform: none; letter-spacing: 0; color: var(--sf-fg); }
.coverage td[data-reaction='ignores'] { color: var(--sf-error); font-weight: 700; }
.coverage td[data-reaction='reacts'] { color: var(--sf-success); font-weight: 700; }
.presets { display: flex; flex-wrap: wrap; gap: 4px 10px; margin: 8px 0 4px; }
.presets label { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; }
.matrix { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 11px; }
.matrix th, .matrix td { padding: 6px 4px; border-bottom: 1px solid var(--sf-line); text-align: center; }
.matrix thead th { font-size: 9px; text-transform: uppercase; letter-spacing: .04em; color: var(--sf-muted); }
.matrix tbody th[scope='row'] { text-align: left; padding-left: 10px; font-weight: 400; color: var(--sf-muted); }
.matrix .matrix-group th { text-align: left; font-weight: 600; color: var(--sf-fg); padding-top: 10px; }
.matrix td button { width: 100%; background: none; border: 0; color: inherit; font: inherit; cursor: pointer; padding: 2px; }
.matrix td button:focus-visible { outline: 2px solid var(--sf-signal-ink); outline-offset: 1px; }
.matrix td[data-problems='true'] { color: var(--sf-error); font-weight: 700; }
.react-box {
  position: fixed; z-index: 2147483644; pointer-events: none; border-radius: 2px;
  border: 2px solid var(--sf-success);
}
.react-box[data-kind='ignores'] { border: 2px dashed var(--sf-error); }
.react-tag {
  position: absolute; top: -1px; left: -1px; max-width: 100%; padding: 1px 6px;
  font-family: var(--sf-mono); font-size: 10px; font-weight: 500;
  border-radius: 0 0 2px 0; white-space: nowrap;
  overflow: hidden; text-overflow: ellipsis;
  background: var(--sf-success); color: var(--sf-signal-fg);
}
.react-box[data-kind='ignores'] .react-tag { background: var(--sf-error); color: #fff; }
.snippet {
  flex: 1; min-width: 0; font-family: var(--sf-mono); font-size: 11px;
  border: 1px solid var(--sf-line-strong); border-radius: 2px; background: var(--sf-bg);
  color: var(--sf-fg); padding: 8px;
}
@media (prefers-reduced-motion: reduce) {
  .switch, .switch::before, .switch::after, button { transition: none; }
  button:active:not(:disabled) { transform: none; }
}
`;
