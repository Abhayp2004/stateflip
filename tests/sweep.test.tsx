import { act, fireEvent, render, waitFor, within } from '@testing-library/react';
import { useContext } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StateBoundary, StateFlipProvider, useUIState } from '../src';
import { StoreContext } from '../src/react/context';
import { useUIOverride } from '../src/react/useUIOverride';
import { HOST_TAG } from '../src/overlay/Overlay';
import type { StateFlipStore } from '../src/core/store';
import { DEFAULT_MODIFIERS } from '../src/core/types';
import { clippedElements } from '../src/modifiers/layout';
import type * as A11yModule from '../src/workflow/a11y';
import { runAxeRules } from '../src/workflow/a11y';
import { getReports, resetReports, setReport } from '../src/workflow/reports';
import {
  clippedIn,
  contrastIn,
  presetModifiers,
  runSweep,
  SWEEP_PRESETS,
} from '../src/workflow/sweep';

function shadow() {
  const host = document.querySelector(HOST_TAG);
  expect(host?.shadowRoot).toBeTruthy();
  return within(host!.shadowRoot as unknown as HTMLElement);
}

vi.mock('../src/workflow/a11y', async () => {
  const actual = await vi.importActual<typeof A11yModule>('../src/workflow/a11y');
  return { ...actual, runAxeRules: vi.fn(actual.runAxeRules) };
});

// `cleanup()` in tests/setup.ts only unmounts Testing Library trees; elements appended
// to document.body by hand survive between `it` blocks and would leak into later tests.
beforeEach(() => {
  document.body.innerHTML = '';
});

/** jsdom has no layout, so clipping is simulated by stubbing scroll/client metrics. */
function clip<T extends HTMLElement>(el: T, axis: 'x' | 'y' = 'x'): T {
  if (axis === 'y') {
    el.style.overflowY = 'hidden';
    Object.defineProperty(el, 'scrollHeight', { value: 200, configurable: true });
    Object.defineProperty(el, 'clientHeight', { value: 100, configurable: true });
  } else {
    el.style.overflowX = 'hidden';
    Object.defineProperty(el, 'scrollWidth', { value: 200, configurable: true });
    Object.defineProperty(el, 'clientWidth', { value: 100, configurable: true });
  }
  return el;
}

function addClipped(attrs: { id?: string; axis?: 'x' | 'y' } = {}): HTMLElement {
  const el = document.createElement('div');
  if (attrs.id) el.setAttribute('data-stateflip-id', attrs.id);
  clip(el, attrs.axis ?? 'x');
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

  it('scopes the scan to a root, so only its descendants count', () => {
    const outside = addClipped();
    const marker = document.createElement('div');
    marker.setAttribute('data-stateflip-id', 'Scoped');
    document.body.appendChild(marker);
    const inside = clip(document.createElement('span'));
    marker.appendChild(inside);

    const found = clippedElements(50, marker);
    expect(found).toEqual([inside]);
    expect(found).not.toContain(outside);
  });
});

describe('clippedIn', () => {
  it('does not let clipped elements outside the subtree consume the limit', () => {
    // 60 clipped elements ahead of the marker in document order: a document-wide
    // scan would exhaust the 50-element guard before reaching the component.
    for (let i = 0; i < 60; i++) addClipped();
    const marker = document.createElement('div');
    marker.setAttribute('data-stateflip-id', 'Scoped');
    document.body.appendChild(marker);
    const inside = clip(document.createElement('span'));
    inside.id = 'needle';
    marker.appendChild(inside);

    const findings = clippedIn('Scoped');
    expect(findings).toHaveLength(1);
    expect(findings[0]!.selector).toContain('needle');
  });

  it('returns nothing when the component has no marker element', () => {
    addClipped();
    expect(clippedIn('Absent')).toEqual([]);
  });
});

describe('runAxeRules', () => {
  it('scopes a rule run to an include context and returns violations', async () => {
    document.body.innerHTML = `
      <div data-stateflip-id="Scoped"><button id="inside"></button></div>
      <div><button id="outside"></button></div>
    `;
    const result = await runAxeRules(
      ['button-name'],
      [['[data-stateflip-id="Scoped"]']],
    );
    expect(result.error).toBeUndefined();
    const targets = result.violations.flatMap((v) => v.nodes.map((n) => String(n.target)));
    expect(targets.length).toBeGreaterThan(0);
    // Scoping must be exclusive: the button outside the include context is never reported.
    expect(targets.join(' ')).toContain('inside');
    expect(targets.join(' ')).not.toContain('outside');
  });

  it('reports a readable error instead of throwing when a rule id is unknown', async () => {
    document.body.innerHTML = '<p>hi</p>';
    const result = await runAxeRules(['not-a-real-rule']);
    expect(result.violations).toEqual([]);
    expect(result.error).toBeTruthy();
  });
});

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
      {/* Keys keep the stubbed metrics off the element React would otherwise reuse. */}
      {empty ? (
        <span key="clips" ref={stub} style={{ overflowX: 'hidden' }}>
          x
        </span>
      ) : (
        <span key="ok">ok</span>
      )}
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

/**
 * Clips only in its REAL content (no override active); every forced fallback renders
 * clean. This is the regression fixture: before the Real row existed, the sweep only
 * ever forced a state, so it could never land on the branch that clips here.
 */
function RealClipper() {
  const override = useUIOverride('RealClipper', undefined, undefined);
  return (
    <div data-stateflip-id="RealClipper">
      {override === null ? (
        <span key="real" ref={stub} style={{ overflowX: 'hidden' }}>
          real content that clips
        </span>
      ) : (
        <span key="fallback">fallback, never clips</span>
      )}
    </div>
  );
}

function RealClipperFixture() {
  return (
    <StateFlipProvider persist={false} overlay={false}>
      <Grab />
      <RealClipper />
    </StateFlipProvider>
  );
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
    // StateBoundary offers `success` (always) and `empty`, so: 2 states x 5 presets.
    expect(report.cells).toHaveLength(2 * SWEEP_PRESETS.length);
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
    // Boundary offers `success` and `empty`, so exactly one cell per state (the
    // RTL preset) may have rtl on.
    expect(seen.filter(Boolean)).toHaveLength(2);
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

describe('contrastIn', () => {
  it('findings are returned and mapped', async () => {
    const { runAxeRules: mockedRunAxeRules } = await import('../src/workflow/a11y');
    vi.mocked(mockedRunAxeRules).mockResolvedValue({
      violations: [
        {
          id: 'color-contrast',
          impact: 'serious',
          help: 'Elements must have sufficient color contrast',
          nodes: [
            {
              target: ['p'],
              any: [{ message: 'Element has insufficient color contrast' }],
            },
          ],
        },
      ],
    });
    document.body.innerHTML = '<div data-stateflip-id="Scoped"><p>text</p></div>';
    const findings = await contrastIn('Scoped');
    expect(findings).toHaveLength(1);
    expect(findings[0]!.kind).toBe('contrast');
    expect(findings[0]!.selector).toBe('p');
    expect(findings[0]!.message).toBe('Element has insufficient color contrast');
  });

  it('error becomes one synthetic finding', async () => {
    const { runAxeRules: mockedRunAxeRules } = await import('../src/workflow/a11y');
    const errorMsg = 'axe-core is not installed. Run: npm install --save-dev axe-core';
    vi.mocked(mockedRunAxeRules).mockResolvedValue({
      violations: [],
      error: errorMsg,
    });
    document.body.innerHTML = '<div data-stateflip-id="Present"></div>';
    const findings = await contrastIn('Present');
    expect(findings).toHaveLength(1);
    expect(findings[0]!.kind).toBe('contrast');
    expect(findings[0]!.message).toBe(errorMsg);
  });

  it('marker guard', async () => {
    const { runAxeRules: mockedRunAxeRules } = await import('../src/workflow/a11y');
    document.body.innerHTML = '<div data-stateflip-id="Present"></div>';
    const findings = await contrastIn('Absent');
    expect(findings).toEqual([]);
    expect(vi.mocked(mockedRunAxeRules)).not.toHaveBeenCalled();
  });
});

describe('runSweep contrast integration', () => {
  it('exclusivity, non-vacuously', async () => {
    const { runAxeRules: mockedRunAxeRules } = await import('../src/workflow/a11y');
    // Mock so EVERY call resolves a violation, guaranteeing findings on any axe call
    vi.mocked(mockedRunAxeRules).mockResolvedValue({
      violations: [
        {
          id: 'color-contrast',
          impact: 'serious',
          help: 'Elements must have sufficient color contrast',
          nodes: [
            {
              target: ['p'],
              any: [{ message: 'Contrast is bad' }],
            },
          ],
        },
      ],
    });
    render(<Fixture />);
    const report = await runSweep(store!, { settle: 1, componentIds: ['Boundary'] });
    const withContrast = report.cells.filter((c) =>
      c.findings.some((f) => f.kind === 'contrast'),
    );
    // Because the mock guarantees a finding on any call, this fails loudly if contrast runs on other presets
    expect(withContrast.length).toBeGreaterThan(0);
    expect(withContrast.every((c) => c.preset === 'darkMode')).toBe(true);
  });
});

import { cellShareUrl, sweepMarkdown } from '../src/workflow/sweep';
import { readUrlState } from '../src/core/persistence';
import type { PresetId, SweepReport } from '../src/workflow/types';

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

  it('uses a markdown link for a remote href and inline code for a localhost href', () => {
    const remote = sweepMarkdown(sample, 'https://app.test/people');
    expect(remote).toContain('[Reproduce](https://app.test/people?uistate=');
    expect(remote).not.toContain('Reproduce: `');

    const local = sweepMarkdown(sample, 'http://localhost:3000/people');
    expect(local).toContain('Reproduce: `/people?uistate=');
    expect(local).not.toContain('[Reproduce](');
  });

  it('says so plainly when nothing failed', () => {
    const clean: SweepReport = { ...sample, cells: [sample.cells[0]!], unmeasured: [] };
    expect(sweepMarkdown(clean)).toContain('No problems found in any combination.');
  });

  it('marks a cancelled run as partial', () => {
    expect(sweepMarkdown({ ...sample, cancelled: true })).toContain(
      '_The run was cancelled, so these results are partial._',
    );
  });

  it('groups rows correctly by component and state with multiple distinct pairs', () => {
    const multiReport: SweepReport = {
      ranAt: 1,
      presets: ['rtl', 'fontScale'],
      cells: [
        { componentId: 'UserList', state: 'error', preset: 'rtl', findings: [] },
        { componentId: 'UserList', state: 'error', preset: 'fontScale', findings: [] },
        { componentId: 'UserList', state: 'loading', preset: 'rtl', findings: [] },
        { componentId: 'UserList', state: 'loading', preset: 'fontScale', findings: [] },
        { componentId: 'Post', state: 'error', preset: 'rtl', findings: [] },
        { componentId: 'Post', state: 'error', preset: 'fontScale', findings: [] },
      ],
      unmeasured: [],
    };
    const md = sweepMarkdown(multiReport);
    // Verify each row appears with correct component and state
    expect(md).toContain('| UserList | error |');
    expect(md).toContain('| UserList | loading |');
    expect(md).toContain('| Post | error |');
  });

  it('handles component ids with spaces in row grouping', () => {
    const spaceReport: SweepReport = {
      ranAt: 1,
      presets: ['rtl', 'fontScale'],
      cells: [
        { componentId: 'User Card', state: 'error', preset: 'rtl', findings: [] },
        { componentId: 'User Card', state: 'error', preset: 'fontScale', findings: [] },
      ],
      unmeasured: [],
    };
    const md = sweepMarkdown(spaceReport);
    // Verify the component name with space is intact
    expect(md).toContain('| User Card | error |');
  });

  it('renders the – not-run glyph when a preset has no cell', () => {
    const partialReport: SweepReport = {
      ranAt: 1,
      presets: ['rtl', 'fontScale', 'viewport'],
      cells: [
        { componentId: 'Button', state: 'loading', preset: 'rtl', findings: [] },
        { componentId: 'Button', state: 'loading', preset: 'fontScale', findings: [] },
        // Note: no cell for viewport preset, so it should show –
      ],
      unmeasured: [],
    };
    const md = sweepMarkdown(partialReport);
    expect(md).toContain('| Button | loading | · | · | – |');
  });

  it('asserts the exact header line', () => {
    const md = sweepMarkdown(sample);
    expect(md).toContain('# StateFlip edge-case matrix');
  });

  it('asserts the exact legend line', () => {
    const md = sweepMarkdown(sample);
    expect(md).toContain('⚠n problems · `·` clean · `–` not run');
  });

  it('asserts the exact alignment row format', () => {
    const md = sweepMarkdown(sample);
    expect(md).toContain('| --- | --- | :-: | :-: |');
  });

  it('renders the Real row with the Real label', () => {
    const realReport: SweepReport = {
      ranAt: 1,
      presets: ['rtl'],
      cells: [{ componentId: 'UserList', state: 'success', preset: 'rtl', findings: [] }],
      unmeasured: [],
    };
    const md = sweepMarkdown(realReport);
    expect(md).toContain('| UserList | Real | · |');
  });
});

describe('the Real row', () => {
  it('is produced for each component, and comes first among that component’s cells', async () => {
    render(<Fixture />);
    const report = await runSweep(store!, { settle: 1 });

    const byComponent = new Map<string, typeof report.cells>();
    for (const cell of report.cells) {
      const group = byComponent.get(cell.componentId) ?? [];
      group.push(cell);
      byComponent.set(cell.componentId, group);
    }

    expect(byComponent.size).toBeGreaterThan(0);
    for (const [, cells] of byComponent) {
      expect(cells[0]!.state).toBe('success');
    }
  });

  it('is the only row that catches a clip hidden by every forced fallback', async () => {
    render(<RealClipperFixture />);
    // Layout only: darkMode also runs the axe contrast rule, which is covered
    // separately and is irrelevant to this clip-detection regression.
    const report = await runSweep(store!, {
      settle: 1,
      componentIds: ['RealClipper'],
      presets: ['rtl', 'fontScale', 'viewport', 'longText'],
    });

    const real = report.cells.filter((c) => c.state === 'success');
    const forced = report.cells.filter((c) => c.state !== 'success');
    expect(real.length).toBeGreaterThan(0);
    expect(forced.length).toBeGreaterThan(0);
    expect(real.every((c) => c.findings.some((f) => f.kind === 'overflow'))).toBe(true);
    expect(forced.every((c) => c.findings.length === 0)).toBe(true);
  });
});

describe('Real cell application and sharing', () => {
  it('cellShareUrl for a Real cell round-trips to empty overrides and the preset’s modifiers', () => {
    const viewport = SWEEP_PRESETS.find((preset) => preset.id === 'viewport')!;
    const realCell = {
      componentId: 'UserList',
      state: 'success' as const,
      preset: viewport.id,
      findings: [],
    };
    const url = cellShareUrl(realCell, 'https://app.test/people');
    // Confirm `isEmptyState` does not strip the param: every preset sets a modifier,
    // so the share link must still carry `uistate`.
    expect(url).toContain('uistate=');
    const decoded = readUrlState(url);
    expect(decoded?.overrides).toEqual({});
    expect(decoded?.modifiers).toEqual(presetModifiers(viewport));
  });

  it('applies a Real cell by hydrating empty overrides plus the preset’s full modifier set', async () => {
    resetReports();
    render(
      <StateFlipProvider persist={false} defaultOpen>
        <Grab />
        <StateBoundary id="Boundary" empty={<p>empty</p>}>
          <p>content</p>
        </StateBoundary>
      </StateFlipProvider>,
    );

    act(() => {
      store!.setOverride('Boundary', 'empty');
    });

    fireEvent.click(shadow().getByRole('button', { name: /run sweep/i }));
    await waitFor(() => expect(getReports().sweep).not.toBeNull());

    const viewport = SWEEP_PRESETS.find((preset) => preset.id === 'viewport')!;
    const cellButton = shadow().getByRole('button', {
      name: new RegExp(`^Boundary, success, ${viewport.label}:`, 'i'),
    });
    fireEvent.click(cellButton);

    const after = store!.getPersistedState();
    expect(after.overrides).toEqual({});
    expect(after.modifiers).toEqual(presetModifiers(viewport));
  });
});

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
    // "150% font" also appears as a preset checkbox label, so getByText on the
    // whole panel would match twice; scope to the matrix table itself.
    const table = shadow().getByRole('table');
    expect(within(table).getByText('150% font')).toBeTruthy();
  });

  it('cancelling a sweep does not break the next run (no stale controller)', async () => {
    resetReports();
    render(
      <StateFlipProvider persist={false} defaultOpen>
        <StateBoundary id="Boundary" empty={<p>empty</p>}>
          <p>content</p>
        </StateBoundary>
      </StateFlipProvider>,
    );

    fireEvent.click(shadow().getByRole('button', { name: /run sweep/i }));
    const cancelButton = await shadow().findByRole('button', { name: /^cancel$/i });
    fireEvent.click(cancelButton);

    await waitFor(() => expect(getReports().sweep?.cancelled).toBe(true));
    expect(getReports().sweep!.cells.length).toBeGreaterThan(0);
    // Boundary offers only `empty`, so a complete run is exactly one cell per preset.
    expect(getReports().sweep!.cells.length).toBeLessThan(SWEEP_PRESETS.length);

    // A stale, already-aborted controller reused across runs would make this second
    // sweep cancel immediately too, instead of completing.
    fireEvent.click(await shadow().findByRole('button', { name: /run sweep/i }));
    // Boundary offers `success` (always) and `empty`, so a complete run is 2 states x presets.
    await waitFor(() =>
      expect(getReports().sweep!.cells.length).toBe(2 * SWEEP_PRESETS.length),
    );
    expect(getReports().sweep!.cancelled).toBeFalsy();
  });

  it('applies a cell by hydrating exactly that combination', async () => {
    resetReports();
    render(
      <StateFlipProvider persist={false} defaultOpen>
        <Grab />
        <StateBoundary id="Boundary" empty={<p>empty</p>}>
          <p>content</p>
        </StateBoundary>
      </StateFlipProvider>,
    );

    fireEvent.click(shadow().getByRole('button', { name: /run sweep/i }));
    await waitFor(() => expect(getReports().sweep).not.toBeNull());

    const viewport = SWEEP_PRESETS.find((preset) => preset.id === 'viewport')!;
    const cellButton = shadow().getByRole('button', {
      name: new RegExp(`^Boundary, empty, ${viewport.label}:`, 'i'),
    });
    fireEvent.click(cellButton);

    const after = store!.getPersistedState();
    expect(after.overrides).toEqual({ Boundary: 'empty' });
    // The full modifier set for the preset, including modifiers the preset itself
    // does not set (those stay at their defaults, not whatever was set before).
    expect(after.modifiers).toEqual(presetModifiers(viewport));
    expect(after.modifiers.rtl).toBe(DEFAULT_MODIFIERS.rtl);
    expect(after.modifiers.fontScale).toBe(DEFAULT_MODIFIERS.fontScale);
  });

  it('renders no column or interactive cell for a preset id outside SWEEP_PRESETS', () => {
    resetReports();
    render(
      <StateFlipProvider persist={false} defaultOpen>
        <StateBoundary id="Boundary" empty={<p>empty</p>}>
          <p>content</p>
        </StateBoundary>
      </StateFlipProvider>,
    );

    // A report whose `presets` carries a bogus id alongside two real ones. Only a
    // test can construct this: `SweepCell['preset']` and `SweepReport['presets']`
    // are typed `PresetId`, so the cast below is required to represent data that
    // should never occur in practice but that the UI must still filter out safely.
    // Set after mount: `StateFlipProvider` resets reports to empty on mount, so
    // setting it before `render` would just get wiped.
    const bogusReport: SweepReport = {
      ranAt: 1,
      presets: ['viewport', 'rtl', 'bogus' as PresetId],
      cells: [
        { componentId: 'Boundary', state: 'empty', preset: 'viewport', findings: [] },
        { componentId: 'Boundary', state: 'empty', preset: 'rtl', findings: [] },
      ],
      unmeasured: [],
    };
    act(() => setReport('sweep', bogusReport));

    const table = shadow().getByRole('table');
    // Exactly the two real presets become columns, in SWEEP_PRESETS order, never
    // the bogus id; "State" is the leading, non-preset column.
    const headers = within(table).getAllByRole('columnheader');
    expect(headers.map((header) => header.textContent)).toEqual(['State', 'RTL', 'Mobile']);
    expect(within(table).queryByRole('button', { name: /bogus/i })).toBeNull();
    // One button per real-preset cell per row; nothing extra for the bogus column.
    expect(within(table).getAllByRole('button')).toHaveLength(2);
  });
});

/** Marks only its loading branch, like a skeleton that owns the marker. */
function LoadingOnlyMarker() {
  const { loading } = useUIState('Partly', { loading: false, data: [1] });
  return loading ? <div data-stateflip-id="Partly">…</div> : <p>unmarked content</p>;
}

describe('cells without a marker', () => {
  it('are reported as not measured even when another state has the marker', async () => {
    render(
      <StateFlipProvider persist={false} overlay={false}>
        <Grab />
        <LoadingOnlyMarker />
      </StateFlipProvider>,
    );
    const report = await runSweep(store!, { settle: 5, presets: ['rtl'] });
    const cell = (state: string) => report.cells.find((c) => c.state === state);
    expect(cell('success')?.unmeasured).toBe(true);
    expect(cell('empty')?.unmeasured).toBe(true);
    expect(cell('loading')?.unmeasured).toBeUndefined();

    const markdown = sweepMarkdown(report);
    expect(markdown).toContain('| Partly | Real | ? |');
    expect(markdown).toContain('| Partly | loading | · |');
    expect(markdown).toContain('No problems found in any measured combination.');
  });

  it('show as not measured in the panel, never as clean', () => {
    render(
      <StateFlipProvider persist={false} defaultOpen>
        <p>app</p>
      </StateFlipProvider>,
    );
    act(() =>
      setReport('sweep', {
        ranAt: 0,
        presets: ['rtl'],
        cells: [
          {
            componentId: 'Partly',
            state: 'empty',
            preset: 'rtl',
            findings: [],
            unmeasured: true,
          },
        ],
        unmeasured: [],
      }),
    );
    expect(shadow().getByRole('button', { name: /Partly, empty, RTL: not measured/ }).textContent).toBe('?');
    act(() => resetReports());
  });
});

describe('spilling text', () => {
  const spill = (style: string, html = 'a label that never wraps') => {
    document.body.innerHTML = `<div data-stateflip-id="Spill"><div id="label" style="${style}">${html}</div></div>`;
    const el = document.getElementById('label')!;
    Object.defineProperty(el, 'scrollWidth', { value: 200, configurable: true });
    Object.defineProperty(el, 'clientWidth', { value: 100, configurable: true });
    return clippedIn('Spill');
  };

  it('is a finding when text runs past its own box', () => {
    const findings = spill('white-space: nowrap');
    expect(findings).toHaveLength(1);
    expect(findings[0]!.selector).toContain('label');
    expect(findings[0]!.message).toMatch(/spills/);
  });

  it('is not reported for scroll containers or elements without their own text', () => {
    expect(spill('overflow-x: auto')).toEqual([]);
    expect(spill('', '<span>child</span>')).toEqual([]);
  });
});
