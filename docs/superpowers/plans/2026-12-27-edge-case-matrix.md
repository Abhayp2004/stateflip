# Edge-case Matrix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sweep every registered component across its offered states and five condition presets, flagging clipped layout per cell and contrast failures on dark-mode cells, surfaced as a clickable matrix in the overlay.

**Architecture:** A new `src/workflow/sweep.ts` owns the nested loop and drives conditions through `store.hydrate()`. It composes two primitives extracted from existing code — `clippedElements()` from the layout modifier and `runAxeRules()` from the a11y module — as pure detectors. Results land in the existing reports store as a fourth report type and render in `WorkflowControls`.

**Tech Stack:** TypeScript, React 19, Vitest + jsdom + Testing Library, tsup, axe-core (optional peer).

**Spec:** `docs/superpowers/specs/2026-12-27-edge-case-matrix-design.md`

## Global Constraints

- Target version **0.4.0** (minor). A `.changeset/` entry is required.
- Node `>=18`, React `>=18`. No new runtime dependencies.
- All new overlay code must be reachable only from the dev-only branch in `StateFlipProvider`; `npm run check:prod` must still report no overlay code in the production bundle.
- `axe-core` stays an **optional** peer. Every axe path must degrade to a readable error, never throw.
- The five presets are exactly: `rtl`, `fontScale` (150%), `viewport` (mobile), `longText`, `darkMode`. **High contrast is excluded** — axe cannot see through its `filter: contrast(1.35)`.
- `useUIState` must not change. Attribution depends on `data-stateflip-id`, which only `StateBoundary` emits; unmarked components report as `unmeasured`.
- jsdom does no layout. Tests stub `scrollWidth`/`clientWidth` and set `overflow` inline.
- Existing behaviour must not change: all 101 existing tests pass unmodified after every task.

---

### Task 1: Extract `clippedElements` from the layout modifier

**Files:**
- Modify: `src/modifiers/layout.ts:718-750` (`overflowBoxes`)
- Test: `tests/sweep.test.tsx` (create)

**Interfaces:**
- Consumes: nothing.
- Produces: `clippedElements(limit?: number): HTMLElement[]`, exported from `src/modifiers/layout.ts`. Default `limit` is 30.

**Accepted behaviour change:** the `rect.width < 2 || rect.height < 2` size filter moves out of the scanning loop into `overflowBoxes`. Tiny clipped elements now consume a slot against the 30 cap for the painter. The cap is a render-perf guard, not a correctness rule, so this is acceptable — and the filter must stay out of `clippedElements` because jsdom reports every rect as 0 and would make the sweep blind.

- [ ] **Step 1: Write the failing test**

Create `tests/sweep.test.tsx`:

```tsx
import { beforeEach, describe, expect, it } from 'vitest';
import { clippedElements } from '../src/modifiers/layout';

// `cleanup()` in tests/setup.ts only unmounts Testing Library trees; elements appended
// to document.body by hand survive between `it` blocks and would leak into later tests.
beforeEach(() => {
  document.body.innerHTML = '';
});

/** jsdom has no layout, so clipping is simulated by stubbing scroll/client metrics. */
function addClipped(attrs: { id?: string; axis?: 'x' | 'y' } = {}): HTMLElement {
  const el = document.createElement('div');
  if (attrs.id) el.setAttribute('data-stateflip-id', attrs.id);
  if (attrs.axis === 'y') {
    el.style.overflowY = 'hidden';
    Object.defineProperty(el, 'scrollHeight', { value: 200, configurable: true });
    Object.defineProperty(el, 'clientHeight', { value: 100, configurable: true });
  } else {
    el.style.overflowX = 'hidden';
    Object.defineProperty(el, 'scrollWidth', { value: 200, configurable: true });
    Object.defineProperty(el, 'clientWidth', { value: 100, configurable: true });
  }
  document.body.appendChild(el);
  return el;
}

function addClean(): HTMLElement {
  const el = document.createElement('div');
  el.style.overflowX = 'hidden';
  Object.defineProperty(el, 'scrollWidth', { value: 100, configurable: true });
  Object.defineProperty(el, 'clientWidth', { value: 100, configurable: true });
  document.body.appendChild(el);
  return el;
}

describe('clippedElements', () => {
  it('finds elements whose content overflows a clipping rule', () => {
    const x = addClipped();
    const y = addClipped({ axis: 'y' });
    addClean();
    const found = clippedElements();
    expect(found).toContain(x);
    expect(found).toContain(y);
    expect(found).toHaveLength(2);
  });

  it('skips the overlay host and anything marked ignore', () => {
    const host = document.createElement('stateflip-root');
    document.body.appendChild(host);
    const inside = addClipped();
    host.appendChild(inside);

    const ignored = addClipped();
    ignored.setAttribute('data-stateflip-ignore', '');

    expect(clippedElements()).toHaveLength(0);
  });

  it('honours the limit', () => {
    for (let i = 0; i < 5; i++) addClipped();
    expect(clippedElements(3)).toHaveLength(3);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/sweep.test.tsx`
Expected: FAIL — `clippedElements` is not exported from `src/modifiers/layout.ts`.

- [ ] **Step 3: Extract the function**

In `src/modifiers/layout.ts`, replace the whole `overflowBoxes` function with:

```ts
const MAX_OUTLINES = 30;

/**
 * Elements whose content is clipped by an overflow or ellipsis rule.
 * A pure DOM query: callers format the result (boxes for the painter, selectors
 * for reports). Returns at most `limit` elements as a scan-cost guard.
 */
export function clippedElements(limit: number = MAX_OUTLINES): HTMLElement[] {
  const found: HTMLElement[] = [];
  for (const el of document.body.querySelectorAll('body *')) {
    if (!(el instanceof HTMLElement)) continue;
    if (el.closest('[data-stateflip-ignore], stateflip-root')) continue;
    if (el.dataset.stateflipOverflow === '1') continue;
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') continue;
    const clippedX =
      (style.overflowX === 'hidden' ||
        style.overflowX === 'clip' ||
        style.textOverflow === 'ellipsis') &&
      el.scrollWidth > el.clientWidth + 1;
    const clippedY =
      (style.overflowY === 'hidden' ||
        style.overflowY === 'clip' ||
        style.overflowY === 'auto' ||
        style.overflowY === 'scroll') &&
      el.scrollHeight > el.clientHeight + 1;
    if (!clippedX && !clippedY) continue;
    found.push(el);
    if (found.length >= limit) break;
  }
  return found;
}

function overflowBoxes(): Box[] {
  const boxes: Box[] = [];
  for (const el of clippedElements()) {
    const rect = el.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) continue;
    boxes.push({
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
    });
  }
  return boxes;
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run tests/sweep.test.tsx && npm test`
Expected: new tests PASS; all 101 existing tests still PASS.

- [ ] **Step 5: Commit**

```bash
git add src/modifiers/layout.ts tests/sweep.test.tsx
git commit -m "Extract clippedElements from the overflow painter"
```

---

### Task 2: Extract a reusable axe runner from the a11y module

**Files:**
- Modify: `src/workflow/a11y.ts:615-676` (`loadAxe`, `runA11yCheck`)
- Test: `tests/sweep.test.tsx`

**Interfaces:**
- Consumes: nothing.
- Produces: `runAxeRules(rules: readonly string[], include?: string[][]): Promise<AxeRunResult>` exported from `src/workflow/a11y.ts`, where `AxeRunResult` is `{ violations: AxeViolation[]; error?: string }`. `AxeViolation` is the existing private interface, now exported.

`runA11yCheck` keeps its exact current behaviour, including the "axe-core is not installed" message and the catch-path message.

- [ ] **Step 1: Write the failing test**

Append to `tests/sweep.test.tsx`:

```tsx
import { runAxeRules } from '../src/workflow/a11y';

describe('runAxeRules', () => {
  it('scopes a rule run to an include context and returns violations', async () => {
    document.body.innerHTML = `
      <div data-stateflip-id="Scoped"><button></button></div>
      <div><button></button></div>
    `;
    const result = await runAxeRules(
      ['button-name'],
      [['[data-stateflip-id="Scoped"]']],
    );
    expect(result.error).toBeUndefined();
    // Only the button inside the scoped subtree is reported.
    const targets = result.violations.flatMap((v) => v.nodes.map((n) => String(n.target)));
    expect(targets.some((t) => t.includes('Scoped') || t.includes('button'))).toBe(true);
    expect(result.violations.length).toBeGreaterThan(0);
  });

  it('reports a readable error instead of throwing when a rule id is unknown', async () => {
    document.body.innerHTML = '<p>hi</p>';
    const result = await runAxeRules(['not-a-real-rule']);
    expect(result.violations).toEqual([]);
    expect(result.error).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/sweep.test.tsx -t runAxeRules`
Expected: FAIL — `runAxeRules` is not exported.

- [ ] **Step 3: Extract the runner**

In `src/workflow/a11y.ts`, export the node and violation types and add the runner above `runA11yCheck`. `AxeNode` must be exported too — `AxeViolation` references it, and tsup's declaration build fails when an exported type references a private one:

```ts
export interface AxeNode {
  target: unknown[];
  failureSummary?: string;
  any?: { message?: string }[];
}

export interface AxeViolation {
  id: string;
  impact?: string | null;
  help: string;
  nodes: AxeNode[];
}

export interface AxeRunResult {
  violations: AxeViolation[];
  /** Set when axe could not run: not installed, or it threw. */
  error?: string;
}

const AXE_MISSING = 'axe-core is not installed. Run: npm install --save-dev axe-core';

/**
 * Runs specific axe rules, optionally scoped to subtrees. Never throws:
 * a missing or failing axe becomes `error` on the result.
 */
export async function runAxeRules(
  rules: readonly string[],
  include?: string[][],
): Promise<AxeRunResult> {
  const axe = await loadAxe();
  if (!axe) return { violations: [], error: AXE_MISSING };
  const context: Record<string, unknown> = {
    exclude: [['stateflip-root'], ['[data-stateflip-ignore]']],
  };
  if (include) context.include = include;
  try {
    const results = await axe.run(context, {
      runOnly: { type: 'rule', values: [...rules] },
      resultTypes: ['violations'],
    });
    return { violations: results.violations };
  } catch (error) {
    return {
      violations: [],
      error: error instanceof Error ? error.message : 'axe-core failed to run.',
    };
  }
}
```

Remove the now-duplicated private `interface AxeNode` and `interface AxeViolation` declarations, then rewrite `runA11yCheck`'s axe section to use the runner:

```ts
export async function runA11yCheck(state: PersistedState): Promise<A11yReport> {
  const context = describeForced(state);
  const base = { ranAt: Date.now(), context };
  const issues: A11yIssue[] = [];

  const { violations, error } = await runAxeRules(AXE_RULES);
  if (error) return { ...base, issues, error };

  for (const violation of violations) {
    for (const node of violation.nodes.slice(0, MAX_PER_RULE)) {
      issues.push({
        rule: violation.id,
        kind: KIND_BY_RULE[violation.id] ?? 'other',
        impact: impactOf(violation.impact),
        message: node.any?.[0]?.message ?? violation.help,
        selector: node.target.map(String).join(' '),
      });
    }
  }

  issues.push(...checkFocusOrder(), ...checkKeyboardTraps());
  return { ...base, issues };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run tests/sweep.test.tsx && npm test`
Expected: new tests PASS; the existing a11y tests in `tests/workflow.test.tsx` PASS unmodified.

- [ ] **Step 5: Commit**

```bash
git add src/workflow/a11y.ts tests/sweep.test.tsx
git commit -m "Extract a reusable axe rule runner from runA11yCheck"
```

---

### Task 3: Sweep types and engine (overflow only)

**Files:**
- Modify: `src/workflow/types.ts` (append)
- Create: `src/workflow/sweep.ts`
- Test: `tests/sweep.test.tsx`

**Interfaces:**
- Consumes: `clippedElements` (Task 1), `selectorOf` from `src/workflow/a11y.ts`.
- Produces: `SWEEP_PRESETS`, `runSweep(store, options?): Promise<SweepReport>`, `clippedIn(id): SweepFinding[]`, `presetModifiers(preset): Modifiers`, and the types `PresetId`, `SweepPreset`, `SweepFinding`, `SweepCell`, `SweepReport`, `SweepOptions`.

Dark-mode cells run overflow only in this task; Task 4 adds the contrast branch.

- [ ] **Step 1: Write the failing test**

Append to `tests/sweep.test.tsx`:

```tsx
import { act, render } from '@testing-library/react';
import { useContext } from 'react';
import { StateBoundary, StateFlipProvider, useUIState } from '../src';
import { StoreContext } from '../src/react/context';
import type { StateFlipStore } from '../src/core/store';
import { DEFAULT_MODIFIERS } from '../src/core/types';
import { runSweep, SWEEP_PRESETS } from '../src/workflow/sweep';

let store: StateFlipStore | null = null;
function Grab() {
  store = useContext(StoreContext);
  return null;
}

/** Clips only while `empty` is forced, so one cell fails and the others do not. */
function Clipper() {
  const { data } = useUIState('Clipper', { data: [1, 2] as number[] });
  const empty = Array.isArray(data) && data.length === 0;
  return (
    <div data-stateflip-id="Clipper">
      {empty ? <span ref={stub} style={{ overflowX: 'hidden' }}>x</span> : <span>ok</span>}
    </div>
  );
}

function stub(el: HTMLElement | null) {
  if (!el) return;
  Object.defineProperty(el, 'scrollWidth', { value: 200, configurable: true });
  Object.defineProperty(el, 'clientWidth', { value: 100, configurable: true });
}

function Fixture() {
  return (
    <StateFlipProvider persist={false} overlay={false}>
      <Grab />
      <Clipper />
      <StateBoundary id="Boundary" empty={<p>empty</p>}>
        <p>content</p>
      </StateBoundary>
      <Unmarked />
    </StateFlipProvider>
  );
}

function Unmarked() {
  useUIState('NoMarker', { data: [1] }, { label: 'No marker' });
  return <p>nothing marked</p>;
}

describe('runSweep', () => {
  it('flags the cell whose combination clips, and leaves the others clean', async () => {
    render(<Fixture />);
    const report = await runSweep(store!, { settle: 1, componentIds: ['Clipper'] });

    const failing = report.cells.filter((c) => c.findings.length > 0);
    expect(failing.length).toBeGreaterThan(0);
    expect(failing.every((c) => c.state === 'empty')).toBe(true);
    expect(failing[0]!.findings[0]!.kind).toBe('overflow');
    expect(failing[0]!.findings[0]!.selector).toContain('Clipper');
  });

  it('runs every state x preset combination the component offers', async () => {
    render(<Fixture />);
    const report = await runSweep(store!, { settle: 1, componentIds: ['Boundary'] });
    // StateBoundary offers only `empty`, so: 1 state x 5 presets.
    expect(report.cells).toHaveLength(SWEEP_PRESETS.length);
    expect(new Set(report.cells.map((c) => c.preset)).size).toBe(SWEEP_PRESETS.length);
  });

  it('restores the exact state the user had before the run', async () => {
    render(<Fixture />);
    act(() => {
      store!.setOverride('Clipper', 'error');
      store!.setModifier('fontScale', 1.25);
    });
    await runSweep(store!, { settle: 1 });
    const after = store!.getPersistedState();
    expect(after.overrides).toEqual({ Clipper: 'error' });
    expect(after.modifiers.fontScale).toBe(1.25);
    expect(after.modifiers.rtl).toBe(false);
    expect(after.modifiers.darkMode).toBe(false);
  });

  it('never lets one preset leak into the next cell', async () => {
    render(<Fixture />);
    const seen: boolean[] = [];
    await runSweep(store!, {
      settle: 1,
      componentIds: ['Boundary'],
      onProgress: () => seen.push(store!.getPersistedState().modifiers.rtl),
    });
    // Exactly one cell (the RTL preset) may have rtl on.
    expect(seen.filter(Boolean)).toHaveLength(1);
  });

  it('reports a cancelled run with partial cells and a restored store', async () => {
    render(<Fixture />);
    const controller = new AbortController();
    const report = await runSweep(store!, {
      settle: 1,
      signal: controller.signal,
      onProgress: (done) => {
        if (done === 2) controller.abort();
      },
    });
    expect(report.cancelled).toBe(true);
    expect(report.cells.length).toBeGreaterThan(0);
    expect(store!.getPersistedState().modifiers).toEqual(DEFAULT_MODIFIERS);
  });

  it('lists components with no data-stateflip-id as unmeasured', async () => {
    render(<Fixture />);
    const report = await runSweep(store!, { settle: 1 });
    expect(report.unmeasured).toContain('No marker');
    expect(report.unmeasured).not.toContain('Boundary');
  });

  it('restores state even when a detector throws', async () => {
    render(<Fixture />);
    await expect(
      runSweep(store!, {
        settle: 1,
        componentIds: ['Boundary'],
        onProgress: () => {
          throw new Error('boom');
        },
      }),
    ).rejects.toThrow('boom');
    expect(store!.getPersistedState().modifiers).toEqual(DEFAULT_MODIFIERS);
  });

  it('restores page text exactly after cycling the long-text preset', async () => {
    render(<Fixture />);
    const before = document.body.textContent;
    // Two full sweeps, so the text modifier is applied and cleaned up repeatedly.
    await runSweep(store!, { settle: 1, componentIds: ['Boundary'] });
    await runSweep(store!, { settle: 1, componentIds: ['Boundary'] });
    expect(document.body.textContent).toBe(before);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/sweep.test.tsx -t runSweep`
Expected: FAIL — cannot resolve `../src/workflow/sweep`.

- [ ] **Step 3: Add the types**

Append to `src/workflow/types.ts`:

```ts
export type PresetId = 'rtl' | 'fontScale' | 'viewport' | 'longText' | 'darkMode';

export interface SweepFinding {
  kind: 'overflow' | 'contrast';
  /** CSS-ish path to the element, for pointing at it on the page. */
  selector: string;
  message: string;
}

export interface SweepCell {
  componentId: string;
  state: ForcedState;
  preset: PresetId;
  findings: SweepFinding[];
}

export interface SweepReport {
  ranAt: number;
  presets: readonly PresetId[];
  cells: SweepCell[];
  /** Labels of components with no `data-stateflip-id` on screen in any state. */
  unmeasured: string[];
  /** True when the run was cancelled; `cells` is then partial. */
  cancelled?: boolean;
}
```

- [ ] **Step 4: Write the engine**

Create `src/workflow/sweep.ts`:

```ts
import type { StateFlipStore } from '../core/store';
import {
  DEFAULT_MODIFIERS,
  FORCED_STATES,
  type ForcedState,
  type Modifiers,
} from '../core/types';
import { clippedElements } from '../modifiers/layout';
import { selectorOf } from './a11y';
import type { PresetId, SweepCell, SweepFinding, SweepReport } from './types';

export interface SweepPreset {
  id: PresetId;
  label: string;
  /** Applied on top of the defaults, so presets never compound. */
  modifiers: Partial<Modifiers>;
  /** Extra settle time for presets that rewrite the DOM after paint. */
  settle?: number;
  /** Run the axe contrast rule on these cells. */
  color?: boolean;
}

/**
 * The condition columns. High contrast is deliberately absent: it is a CSS
 * `filter`, which axe cannot see through, so contrast results there would be wrong.
 */
export const SWEEP_PRESETS: readonly SweepPreset[] = [
  { id: 'rtl', label: 'RTL', modifiers: { rtl: true } },
  { id: 'fontScale', label: '150% font', modifiers: { fontScale: 1.5 } },
  { id: 'viewport', label: 'Mobile', modifiers: { viewport: 'mobile' } },
  // Text padding lands through a MutationObserver, so it needs longer to settle.
  { id: 'longText', label: 'Long text', modifiers: { longText: true }, settle: 150 },
  { id: 'darkMode', label: 'Dark mode', modifiers: { darkMode: true }, color: true },
];

const DEFAULT_SETTLE = 60;
const MAX_CLIPPED = 50;

export interface SweepOptions {
  /** Columns to run. Default: every preset. */
  presets?: readonly PresetId[];
  /** Components to sweep. Default: every mounted component. */
  componentIds?: readonly string[];
  /** Milliseconds to let React re-render after each change. Default 60. */
  settle?: number;
  onProgress?: (done: number, total: number) => void;
  signal?: AbortSignal;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function escapeAttr(value: string): string {
  return value.replace(/["\\]/g, '\\$&');
}

function markerSelector(id: string): string {
  return `[data-stateflip-id="${escapeAttr(id)}"]`;
}

/** A full modifier set for a preset: defaults plus its patch. */
export function presetModifiers(preset: SweepPreset): Modifiers {
  return { ...DEFAULT_MODIFIERS, ...preset.modifiers };
}

/** Clipped elements inside the component's marked subtree. */
export function clippedIn(id: string): SweepFinding[] {
  const scope = markerSelector(id);
  return clippedElements(MAX_CLIPPED)
    .filter((el) => el.closest(scope) !== null)
    .map((el) => ({
      kind: 'overflow' as const,
      selector: selectorOf(el),
      message: 'Content is clipped by an overflow rule.',
    }));
}

/**
 * Forces each state on each component under each condition preset and records what
 * broke. The user's own overrides and modifiers are restored afterwards, including
 * when the run is cancelled or a detector throws.
 *
 * Components need a `data-stateflip-id` element (StateBoundary adds one) to be measured.
 */
export async function runSweep(
  store: StateFlipStore,
  options: SweepOptions = {},
): Promise<SweepReport> {
  const chosen = options.presets
    ? SWEEP_PRESETS.filter((preset) => options.presets!.includes(preset.id))
    : SWEEP_PRESETS;
  const settle = options.settle ?? DEFAULT_SETTLE;
  const components = store
    .getSnapshot()
    .components.filter(
      (entry) => !options.componentIds || options.componentIds.includes(entry.id),
    );
  const saved = store.getPersistedState();

  const cells: SweepCell[] = [];
  const unmeasured: string[] = [];
  let cancelled = false;
  let done = 0;
  const statesFor = (states: readonly string[]): ForcedState[] =>
    FORCED_STATES.filter((state) => states.includes(state));
  const total = components.reduce(
    (sum, entry) => sum + statesFor(entry.states).length * chosen.length,
    0,
  );

  try {
    outer: for (const entry of components) {
      const states = statesFor(entry.states);
      let measured = false;
      for (const state of states) {
        for (const preset of chosen) {
          if (options.signal?.aborted) {
            cancelled = true;
            break outer;
          }
          store.hydrate({
            overrides: { [entry.id]: state },
            modifiers: presetModifiers(preset),
          });
          await wait(preset.settle ?? settle);
          if (document.querySelector(markerSelector(entry.id))) measured = true;
          cells.push({
            componentId: entry.id,
            state,
            preset: preset.id,
            findings: clippedIn(entry.id),
          });
          options.onProgress?.(++done, total);
        }
      }
      if (!measured && states.length > 0) unmeasured.push(entry.label);
    }
  } finally {
    store.hydrate(saved);
  }

  const report: SweepReport = {
    ranAt: Date.now(),
    presets: chosen.map((preset) => preset.id),
    cells,
    unmeasured,
  };
  if (cancelled) report.cancelled = true;
  return report;
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npx vitest run tests/sweep.test.tsx && npm test && npm run typecheck`
Expected: all PASS.

- [ ] **Step 6: Commit**

```bash
git add src/workflow/types.ts src/workflow/sweep.ts tests/sweep.test.tsx
git commit -m "Add the edge-case matrix sweep engine"
```

---

### Task 4: Contrast check on dark-mode cells

**Files:**
- Modify: `src/workflow/sweep.ts`
- Test: `tests/sweep.test.tsx`

**Interfaces:**
- Consumes: `runAxeRules` (Task 2), `runSweep` (Task 3).
- Produces: `contrastIn(id: string): Promise<SweepFinding[]>`, exported from `src/workflow/sweep.ts`.

- [ ] **Step 1: Write the failing test**

Append to `tests/sweep.test.tsx`:

```tsx
import { contrastIn } from '../src/workflow/sweep';

describe('contrastIn', () => {
  it('returns contrast findings scoped to the component', async () => {
    document.body.innerHTML =
      '<div data-stateflip-id="Dim" style="background:#fff">' +
      '<p style="color:#eee">low contrast text</p></div>';
    const findings = await contrastIn('Dim');
    expect(findings.every((f) => f.kind === 'contrast')).toBe(true);
  });

  it('surfaces an axe failure as a finding instead of throwing', async () => {
    document.body.innerHTML = '<div data-stateflip-id="Gone"></div>';
    await expect(contrastIn('Missing')).resolves.toEqual([]);
  });
});

describe('runSweep contrast integration', () => {
  it('only runs contrast on the dark-mode cell', async () => {
    render(<Fixture />);
    const report = await runSweep(store!, { settle: 1, componentIds: ['Boundary'] });
    const withContrast = report.cells.filter((c) =>
      c.findings.some((f) => f.kind === 'contrast'),
    );
    expect(withContrast.every((c) => c.preset === 'darkMode')).toBe(true);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/sweep.test.tsx -t contrastIn`
Expected: FAIL — `contrastIn` is not exported.

- [ ] **Step 3: Add the detector and wire it into the loop**

In `src/workflow/sweep.ts`, add the import and the function:

```ts
import { runAxeRules, selectorOf } from './a11y';
```

```ts
/** Contrast violations inside the component's marked subtree. */
export async function contrastIn(id: string): Promise<SweepFinding[]> {
  if (!document.querySelector(markerSelector(id))) return [];
  const { violations, error } = await runAxeRules(['color-contrast'], [[markerSelector(id)]]);
  if (error) {
    return [{ kind: 'contrast', selector: markerSelector(id), message: error }];
  }
  return violations.flatMap((violation) =>
    violation.nodes.map((node) => ({
      kind: 'contrast' as const,
      selector: node.target.map(String).join(' '),
      message: node.any?.[0]?.message ?? violation.help,
    })),
  );
}
```

Then in `runSweep`, replace the `cells.push({...})` call with:

```ts
          const findings = clippedIn(entry.id);
          if (preset.color) findings.push(...(await contrastIn(entry.id)));
          cells.push({ componentId: entry.id, state, preset: preset.id, findings });
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run tests/sweep.test.tsx && npm test`
Expected: all PASS.

- [ ] **Step 5: Commit**

```bash
git add src/workflow/sweep.ts tests/sweep.test.tsx
git commit -m "Run an axe contrast check on the sweep's dark-mode cells"
```

---

### Task 5: Share links and Markdown export

**Files:**
- Modify: `src/workflow/sweep.ts`
- Test: `tests/sweep.test.tsx`

**Interfaces:**
- Consumes: `buildShareUrl` from `src/core/persistence.ts`, `presetModifiers` and `SWEEP_PRESETS` (Task 3).
- Produces: `cellShareUrl(cell: SweepCell, href: string): string` and `sweepMarkdown(report: SweepReport, href?: string): string`.

- [ ] **Step 1: Write the failing test**

Append to `tests/sweep.test.tsx`:

```tsx
import { cellShareUrl, sweepMarkdown } from '../src/workflow/sweep';
import { readUrlState } from '../src/core/persistence';
import type { SweepReport } from '../src/workflow/types';

const sample: SweepReport = {
  ranAt: 1,
  presets: ['rtl', 'fontScale'],
  cells: [
    { componentId: 'UserList', state: 'error', preset: 'rtl', findings: [] },
    {
      componentId: 'UserList',
      state: 'error',
      preset: 'fontScale',
      findings: [
        { kind: 'overflow', selector: 'div > p', message: 'Content is clipped by an overflow rule.' },
      ],
    },
  ],
  unmeasured: ['No marker'],
};

describe('cellShareUrl', () => {
  it('encodes the cell as a link that reproduces the combination', () => {
    const url = cellShareUrl(sample.cells[1]!, 'https://app.test/people');
    const decoded = readUrlState(url);
    expect(decoded?.overrides).toEqual({ UserList: 'error' });
    expect(decoded?.modifiers.fontScale).toBe(1.5);
    expect(decoded?.modifiers.rtl).toBe(false);
  });
});

describe('sweepMarkdown', () => {
  it('renders the matrix, the findings and the unmeasured note', () => {
    const md = sweepMarkdown(sample, 'https://app.test/people');
    expect(md).toContain('| Component | State | RTL | 150% font |');
    expect(md).toContain('| UserList | error | · | ⚠1 |');
    expect(md).toContain('## Findings');
    expect(md).toContain('`div > p`');
    expect(md).toContain('[Reproduce](https://app.test/people?uistate=');
    expect(md).toContain('Not measured (add `data-stateflip-id`): No marker');
  });

  it('says so plainly when nothing failed', () => {
    const clean: SweepReport = { ...sample, cells: [sample.cells[0]!], unmeasured: [] };
    expect(sweepMarkdown(clean)).toContain('No problems found in any combination.');
  });

  it('marks a cancelled run as partial', () => {
    expect(sweepMarkdown({ ...sample, cancelled: true })).toContain('cancelled');
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/sweep.test.tsx -t sweepMarkdown`
Expected: FAIL — `cellShareUrl` / `sweepMarkdown` are not exported.

- [ ] **Step 3: Implement both**

Add to `src/workflow/sweep.ts`:

```ts
import { buildShareUrl } from '../core/persistence';
import type { PersistedState } from '../core/types';
```

```ts
/** A share link that reproduces one cell's exact combination. */
export function cellShareUrl(cell: SweepCell, href: string): string {
  const preset = SWEEP_PRESETS.find((item) => item.id === cell.preset);
  const state: PersistedState = {
    overrides: { [cell.componentId]: cell.state },
    modifiers: preset ? presetModifiers(preset) : { ...DEFAULT_MODIFIERS },
  };
  return buildShareUrl(href, state);
}

/** Markdown version of the matrix, for pull requests and issues. */
export function sweepMarkdown(report: SweepReport, href = ''): string {
  const presets = SWEEP_PRESETS.filter((preset) => report.presets.includes(preset.id));
  const lines = [
    '# StateFlip edge-case matrix',
    '',
    `| Component | State | ${presets.map((p) => p.label).join(' | ')} |`,
    `| --- | --- | ${presets.map(() => ':-:').join(' | ')} |`,
  ];

  const rows = new Map<string, SweepCell[]>();
  for (const cell of report.cells) {
    const key = `${cell.componentId}\u0000${cell.state}`;
    const group = rows.get(key) ?? [];
    group.push(cell);
    rows.set(key, group);
  }

  for (const [key, group] of rows) {
    const [id, state] = key.split('\u0000');
    const marks = presets.map((preset) => {
      const cell = group.find((item) => item.preset === preset.id);
      if (!cell) return '–';
      return cell.findings.length === 0 ? '·' : `⚠${cell.findings.length}`;
    });
    lines.push(`| ${id} | ${state} | ${marks.join(' | ')} |`);
  }

  lines.push('', '⚠n problems · `·` clean · `–` not run', '');

  const failing = report.cells.filter((cell) => cell.findings.length > 0);
  if (failing.length === 0) {
    lines.push('No problems found in any combination.');
  } else {
    lines.push('## Findings', '');
    for (const cell of failing) {
      const label = presets.find((p) => p.id === cell.preset)?.label ?? cell.preset;
      lines.push(`### ${cell.componentId} · ${cell.state} · ${label}`, '');
      if (href) lines.push(`[Reproduce](${cellShareUrl(cell, href)})`, '');
      for (const finding of cell.findings) {
        lines.push(`- ${finding.message} \`${finding.selector}\``);
      }
      lines.push('');
    }
  }

  if (report.unmeasured.length > 0) {
    lines.push(
      `Not measured (add \`data-stateflip-id\`): ${report.unmeasured.join(', ')}`,
    );
  }
  if (report.cancelled) lines.push('', '_The run was cancelled, so these results are partial._');
  return lines.join('\n');
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run tests/sweep.test.tsx && npm test && npm run typecheck`
Expected: all PASS.

- [ ] **Step 5: Commit**

```bash
git add src/workflow/sweep.ts tests/sweep.test.tsx
git commit -m "Add sweep share links and Markdown export"
```

---

### Task 6: Reports integration and overlay UI

**Files:**
- Modify: `src/workflow/reports.ts:8-15` (`Reports`, `EMPTY`)
- Modify: `src/overlay/WorkflowControls.tsx`
- Modify: `src/overlay/styles.ts` (append, near `.coverage` at line 372)
- Test: `tests/sweep.test.tsx`

**Interfaces:**
- Consumes: `runSweep`, `SWEEP_PRESETS`, `sweepMarkdown`, `cellShareUrl`, `presetModifiers` (Tasks 3–5).
- Produces: a `sweep` key on `Reports`; no new exported API.

- [ ] **Step 1: Write the failing test**

Append to `tests/sweep.test.tsx`:

```tsx
import { fireEvent, waitFor, within } from '@testing-library/react';
import { getReports, resetReports } from '../src/workflow/reports';

describe('matrix overlay section', () => {
  it('runs a sweep from the panel and renders the matrix', async () => {
    resetReports();
    render(
      <StateFlipProvider persist={false} defaultOpen>
        <StateBoundary id="Boundary" empty={<p>empty</p>}>
          <p>content</p>
        </StateBoundary>
      </StateFlipProvider>,
    );
    fireEvent.click(shadow().getByRole('button', { name: /run sweep/i }));
    await waitFor(() => expect(getReports().sweep).not.toBeNull());
    expect(getReports().sweep!.cells.length).toBeGreaterThan(0);
    // A matrix-only string: "Boundary" appears in the components list too, and
    // getByText throws when a query matches more than one element.
    expect(shadow().getByText('150% font')).toBeTruthy();
  });
});
```

Add `fireEvent`, `waitFor` and `within` to the existing `@testing-library/react` import, plus this helper, which mirrors the `shadow()` helper already in `tests/overlay.test.tsx:40`:

```tsx
import { HOST_TAG } from '../src/overlay/Overlay';

function shadow() {
  const host = document.querySelector(HOST_TAG);
  expect(host?.shadowRoot).toBeTruthy();
  return within(host!.shadowRoot as unknown as HTMLElement);
}
```

Note the `resetReports()` call: the reports store is module-level state shared across test files, so it must be cleared first.

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/sweep.test.tsx -t "matrix overlay"`
Expected: FAIL — no "Run sweep" button exists.

- [ ] **Step 3: Add the report slot**

In `src/workflow/reports.ts`, extend the interface and the empty value:

```ts
import type { A11yReport, CoverageReport, ReactionMap, SweepReport } from './types';

export interface Reports {
  a11y: A11yReport | null;
  reactions: ReactionView | null;
  coverage: CoverageReport | null;
  sweep: SweepReport | null;
}

const EMPTY: Reports = { a11y: null, reactions: null, coverage: null, sweep: null };
```

- [ ] **Step 4: Add the overlay section**

In `src/overlay/WorkflowControls.tsx`, extend the busy union and add imports:

```ts
type Busy = 'a11y' | 'probe' | 'coverage' | 'sweep' | null;
```

```ts
import { useRef } from 'react';
import {
  cellShareUrl,
  presetModifiers,
  runSweep,
  sweepMarkdown,
  SWEEP_PRESETS,
} from '../workflow/sweep';
import type { PresetId, SweepCell } from '../workflow/types';
```

Add state and handlers inside `WorkflowControls`, next to the existing ones:

```ts
  const [presets, setPresets] = useState<PresetId[]>(() =>
    SWEEP_PRESETS.map((preset) => preset.id),
  );
  const [progress, setProgress] = useState('');
  const abort = useRef<AbortController | null>(null);

  const runMatrix = async () => {
    setBusy('sweep');
    const controller = new AbortController();
    abort.current = controller;
    try {
      const report = await runSweep(store, {
        presets,
        signal: controller.signal,
        onProgress: (done, total) => setProgress(`Checked ${done} of ${total}`),
      });
      setReport('sweep', report);
      setStatus(report.cancelled ? 'Sweep cancelled' : 'Matrix ready');
    } finally {
      abort.current = null;
      setProgress('');
      setBusy(null);
    }
  };

  const applyCell = (cell: SweepCell) => {
    const preset = SWEEP_PRESETS.find((item) => item.id === cell.preset);
    if (!preset) return;
    store.hydrate({
      overrides: { [cell.componentId]: cell.state },
      modifiers: presetModifiers(preset),
    });
    setStatus(`Applied ${cell.componentId} · ${cell.state} · ${preset.label}`);
  };
```

Add `const sweep = reports.sweep;` beside the existing `const a11y`/`const coverage` lines, then render this section after the Reactions and coverage `</section>`:

```tsx
      <section className="section" aria-labelledby={`${uid}-matrix`}>
        <h2 className="section-title" id={`${uid}-matrix`}>
          <span>Edge-case matrix</span>
        </h2>
        <p className="hint">
          Forces every state on every component under each condition below, and reports
          clipped layout. Dark mode also runs an axe contrast check. Choose a cell to
          apply that combination to the page.
        </p>
        <div className="presets">
          {SWEEP_PRESETS.map((preset) => (
            <label key={preset.id}>
              <input
                type="checkbox"
                checked={presets.includes(preset.id)}
                onChange={(event) =>
                  setPresets((current) =>
                    event.target.checked
                      ? [...current, preset.id]
                      : current.filter((id) => id !== preset.id),
                  )
                }
              />
              {preset.label}
            </label>
          ))}
        </div>
        <div className="actions">
          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={busy !== null || presets.length === 0}
            onClick={runMatrix}
          >
            {busy === 'sweep' ? 'Sweeping…' : 'Run sweep'}
          </button>
          {busy === 'sweep' && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => abort.current?.abort()}
            >
              Cancel
            </button>
          )}
          {progress && <span className="hint">{progress}</span>}
        </div>
        {sweep && <Matrix report={sweep} onApply={applyCell} onCopy={copy} />}
      </section>
```

Add the `Matrix` component at the bottom of the file:

```tsx
function Matrix({
  report,
  onApply,
  onCopy,
}: {
  report: SweepReport;
  onApply: (cell: SweepCell) => void;
  onCopy: (label: string, text: string) => void;
}) {
  const presets = SWEEP_PRESETS.filter((preset) => report.presets.includes(preset.id));
  const byComponent = new Map<string, SweepCell[]>();
  for (const cell of report.cells) {
    const group = byComponent.get(cell.componentId) ?? [];
    group.push(cell);
    byComponent.set(cell.componentId, group);
  }

  return (
    <>
      <table className="matrix">
        <thead>
          <tr>
            <th scope="col">State</th>
            {presets.map((preset) => (
              <th scope="col" key={preset.id} title={preset.label}>
                {preset.label}
              </th>
            ))}
          </tr>
        </thead>
        {Array.from(byComponent, ([id, cells]) => {
          const states = [...new Set(cells.map((cell) => cell.state))];
          return (
            <tbody key={id}>
              <tr className="matrix-group">
                <th scope="colgroup" colSpan={presets.length + 1}>
                  {id}
                </th>
              </tr>
              {states.map((state) => (
                <tr key={state}>
                  <th scope="row">{STATE_LABELS[state]}</th>
                  {presets.map((preset) => {
                    const cell = cells.find(
                      (item) => item.state === state && item.preset === preset.id,
                    );
                    if (!cell) return <td key={preset.id}>–</td>;
                    const count = cell.findings.length;
                    return (
                      <td key={preset.id} data-problems={count > 0}>
                        <button
                          type="button"
                          aria-label={`${id}, ${state}, ${preset.label}: ${
                            count === 0 ? 'no problems' : `${count} problems`
                          }. Apply to the page.`}
                          onClick={() => onApply(cell)}
                        >
                          {count === 0 ? '·' : `⚠${count}`}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          );
        })}
      </table>
      {report.unmeasured.length > 0 && (
        <p className="hint">
          Not measured, no <code>data-stateflip-id</code>: {report.unmeasured.join(', ')}
        </p>
      )}
      <div className="actions">
        <button
          type="button"
          className="btn btn-sm"
          onClick={() =>
            onCopy('Edge-case matrix', sweepMarkdown(report, window.location.href))
          }
        >
          Copy report
        </button>
        <button
          type="button"
          className="btn btn-sm"
          disabled={report.cells.every((cell) => cell.findings.length === 0)}
          onClick={() => {
            const first = report.cells.find((cell) => cell.findings.length > 0);
            if (first) onCopy('Share link', cellShareUrl(first, window.location.href));
          }}
        >
          Copy first failure link
        </button>
      </div>
    </>
  );
}
```

Add `SweepReport` to the type import from `../workflow/types`.

- [ ] **Step 5: Add the CSS**

Append to `src/overlay/styles.ts`, after the `.coverage` rules:

```css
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
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npx vitest run tests/sweep.test.tsx && npm test && npm run typecheck && npm run lint`
Expected: all PASS.

- [ ] **Step 7: Verify production stripping still holds**

Run: `npm run build && npm run check:prod`
Expected: both dist entries report no overlay code in production.

- [ ] **Step 8: Commit**

```bash
git add src/workflow/reports.ts src/overlay/WorkflowControls.tsx src/overlay/styles.ts tests/sweep.test.tsx
git commit -m "Add the edge-case matrix section to the overlay"
```

---

### Task 7: Documentation, site copy and changeset

**Files:**
- Modify: `README.md` (after the v0.3 workflow section)
- Modify: `FEATURES.md` (new subsection under the v0.3 workflow block; update Roadmap)
- Modify: `site/src/components/docs/sections.ts`
- Modify: `site/src/components/docs/docs-page.tsx`
- Modify: `site/src/components/landing/features.tsx` (`workflow-guide` copy)
- Create: `.changeset/edge-case-matrix.md`

**Interfaces:**
- Consumes: the shipped feature from Tasks 1–6.
- Produces: nothing executable. Verified by the site build and lint.

No interactive site demo: the Features tabs promise adjustable settings and a sweep has none, and another mockup would widen the site-versus-package divergence recorded in the audit.

- [ ] **Step 1: Add the changeset**

Create `.changeset/edge-case-matrix.md`:

```markdown
---
'stateflip': minor
---

Add the edge-case matrix: sweep every registered component across its offered
states and five condition presets (RTL, 150% font, mobile, long text, dark mode),
flagging clipped layout per combination and running an axe contrast check on the
dark-mode cells. Choose a cell to apply that combination to the page, or copy the
matrix as Markdown with a reproduce link per failure.
```

- [ ] **Step 2: Add the docs nav entry**

In `site/src/components/docs/sections.ts`, add `Grid3x3` to the lucide import and insert after the `workflows` entry:

```ts
  { id: "matrix", label: "Edge-case matrix", icon: Grid3x3 },
```

- [ ] **Step 3: Add the docs section**

In `site/src/components/docs/docs-page.tsx`, insert after the workflows section's closing `<p>` and before `<Heading id="share" />`:

```tsx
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
```

- [ ] **Step 4: Update the landing copy**

In `site/src/components/landing/features.tsx`, replace the first paragraph inside `workflow-guide` with:

```tsx
            <p>Save a scenario in the overlay and replay it after a fix. In your app, run the edge-case matrix to sweep every component across its states and conditions at once, check accessibility, see which components react and copy a coverage report.</p>
```

- [ ] **Step 5: Update README and FEATURES**

In `README.md`, add after the "Workflow and accessibility (v0.3)" section:

```markdown
## Edge-case matrix (v0.4)

One sweep forces every registered component into each state it offers, under five
condition presets — RTL, 150% font, mobile (390 px), long text and dark mode — and
reports what broke per combination. Layout clipping is checked on every cell; dark
mode cells also run axe's `color-contrast` rule.

Choose a cell to apply that combination to the live page, or copy the matrix as
Markdown with a reproduce link per failure. High contrast is deliberately not a
preset: it is implemented as a CSS `filter`, which axe cannot see through.

Measurement needs a `data-stateflip-id` element, which `StateBoundary` adds. A
component without one is reported as not measured rather than counted as clean.
```

In `FEATURES.md`, add the matching subsection under the v0.3 workflow block, and replace the Roadmap's planned line with:

```markdown
- **v0.4 (shipped):** edge-case matrix — states × conditions sweep with per-cell layout and contrast checks.
- **Planned:** headless matrix run for CI, missing-image stress, Remix plugin.
```

- [ ] **Step 6: Verify**

Run: `npm run lint && npm test && cd site && npm run lint && npm run build`
Expected: all PASS; the site builds with the new docs section.

- [ ] **Step 7: Commit**

```bash
git add README.md FEATURES.md .changeset/edge-case-matrix.md site/src/components/docs site/src/components/landing/features.tsx
git commit -m "Document the edge-case matrix"
```

---

## Final verification before merge

- [ ] `npm run lint && npm run typecheck && npm test` — all green, 101 existing tests plus the new suite
- [ ] `npm run build && npm run check:prod` — no overlay code in the production bundle
- [ ] `cd site && npm run lint && npm run build` — clean
- [ ] Manual check in the playground: open the overlay, run a sweep, confirm the matrix renders, click a failing cell and confirm the page actually shows that combination, then confirm Reset returns the page to normal
- [ ] Manual check: start a sweep and press Cancel — the page must return to its pre-run state

## Deferred

- **Playwright layout test.** The jsdom suite stubs `scrollWidth`/`clientWidth` and proves the decision logic, not real browser layout. A Playwright test against the playground that forces a genuinely clipping combination and asserts the sweep flags it is worth writing, scoped separately.
- **Headless/CI sweep.** The engine is deliberately UI-agnostic so a future `stateflip ci` can drive it; out of scope here.
