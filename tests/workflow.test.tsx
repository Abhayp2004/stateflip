import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useContext } from 'react';
import { describe, expect, it } from 'vitest';
import { StateBoundary, StateFlipProvider, useUIState } from '../src';
import { DEFAULT_MODIFIERS, type PersistedState } from '../src/core/types';
import type { StateFlipStore } from '../src/core/store';
import { HOST_TAG } from '../src/overlay/Overlay';
import { withStateFlip as nextConfig } from '../src/plugins/next';
import { stateflip as vitePlugin } from '../src/plugins/vite';
import {
  scenarioStory,
  stateStories,
  stateStory,
  withStateFlip,
} from '../src/plugins/storybook';
import { StoreContext } from '../src/react/context';
import { checkFocusOrder, checkKeyboardTraps, runA11yCheck } from '../src/workflow/a11y';
import { buildCoverage, coverageMarkdown } from '../src/workflow/coverage';
import { probeReactions } from '../src/workflow/reactions';
import { getReports, resetReports, setReport } from '../src/workflow/reports';
import {
  deleteScenario,
  loadScenarios,
  saveScenario,
  suggestScenarioName,
} from '../src/workflow/scenarios';
import {
  cypressSnippet,
  modifierDiff,
  playwrightSnippet,
  storybookSnippet,
} from '../src/workflow/snippets';
import type { Scenario } from '../src/workflow/types';

const state = (
  overrides: PersistedState['overrides'] = {},
  modifiers: Partial<PersistedState['modifiers']> = {},
): PersistedState => ({ overrides, modifiers: { ...DEFAULT_MODIFIERS, ...modifiers } });

const rtlEmptySlow = state({ UserList: 'empty' }, { rtl: true, network: 'slow' });

function scenarioOf(name: string, persisted: PersistedState): Scenario {
  return { id: 's1', name, createdAt: 1, state: persisted };
}

describe('scenarios', () => {
  it('names a combination in a readable way', () => {
    expect(suggestScenarioName(rtlEmptySlow)).toBe('RTL + empty + slow network');
    expect(suggestScenarioName(state())).toBe('Natural state');
  });

  it('saves, replaces by name, loads and deletes', () => {
    saveScenario('Checkout', rtlEmptySlow);
    saveScenario('checkout', state({ Cart: 'error' }));
    const list = loadScenarios();
    expect(list).toHaveLength(1);
    expect(list[0]!.state.overrides).toEqual({ Cart: 'error' });
    expect(deleteScenario(list[0]!.id)).toEqual([]);
  });

  it('ignores corrupt storage', () => {
    localStorage.setItem('stateflip:scenarios:v1', '{not json');
    expect(loadScenarios()).toEqual([]);
    localStorage.setItem(
      'stateflip:scenarios:v1',
      JSON.stringify([{ id: 'a', name: 'x', createdAt: 1, code: '!!!' }]),
    );
    expect(loadScenarios()).toEqual([]);
  });
});

describe('snippets', () => {
  const scenario = scenarioOf('RTL + empty "list"', rtlEmptySlow);
  const href = 'http://localhost:3000/users?page=2';

  it('writes a Playwright test using a relative share link', () => {
    const code = playwrightSnippet(scenario, href);
    expect(code).toContain("from '@playwright/test'");
    expect(code).toMatch(/page\.goto\("\/users\?page=2&uistate=/);
    expect(code).toContain('[data-stateflip-id=\\"UserList\\"]');
    expect(code).not.toContain('localhost');
    // The name contains quotes, so it must be escaped to stay valid JavaScript.
    expect(code).toContain('test("RTL + empty \\"list\\""');
  });

  it('writes a Cypress test', () => {
    const code = cypressSnippet(scenario, href);
    expect(code).toMatch(/cy\.visit\("\/users\?page=2&uistate=/);
    expect(code).toContain('cy.screenshot("rtl-empty-list")');
    expect(code).toContain(".children().first().should('be.visible')");
  });

  it('writes a Storybook story with only non-default modifiers', () => {
    expect(modifierDiff(rtlEmptySlow.modifiers)).toEqual({ rtl: true, network: 'slow' });
    const code = storybookSnippet(scenario);
    expect(code).toContain('export const RTLEmptyList: StoryObj');
    expect(code).toContain('"UserList": "empty"');
    expect(code).toContain('"rtl": true');
    expect(code).not.toContain('"darkMode"');
  });
});

describe('accessibility', () => {
  it('finds a missing label with axe', async () => {
    render(<input type="text" />);
    const report = await runA11yCheck(state());
    expect(report.error).toBeUndefined();
    expect(report.issues.some((issue) => issue.kind === 'label')).toBe(true);
  });

  it('flags positive tabindex', () => {
    render(
      <div>
        <button tabIndex={3}>One</button>
        <button>Two</button>
      </div>,
    );
    expect(checkFocusOrder().some((issue) => issue.kind === 'focus-order')).toBe(true);
  });

  it('flags a Tab key handler that cancels navigation', () => {
    render(
      <div
        onKeyDown={(event) => {
          if (event.key === 'Tab') event.preventDefault();
        }}
      >
        <button>One</button>
        <button>Two</button>
      </div>,
    );
    expect(checkKeyboardTraps().some((issue) => issue.kind === 'keyboard-trap')).toBe(
      true,
    );
  });

  it('is quiet for a well-formed page', async () => {
    render(
      <main>
        <button>Save</button>
        <label>
          Name <input type="text" />
        </label>
      </main>,
    );
    expect((await runA11yCheck(state())).issues).toEqual([]);
    expect(checkFocusOrder()).toEqual([]);
    expect(checkKeyboardTraps()).toEqual([]);
  });
});

function Ignorer() {
  // Offers states but renders the same thing for all of them.
  useUIState('Ignorer', { loading: false, error: null as Error | null, data: [1] });
  return <p>always the same</p>;
}

function MarkedWhileLoading() {
  const { loading } = useUIState(
    'Stats',
    { loading: false, error: null as Error | null, data: [1] },
    { label: 'Stats header' },
  );
  return loading ? <div data-stateflip-id="Stats">skeleton</div> : <p>stats</p>;
}

function Unmarked() {
  useUIState('Hidden', { loading: false, data: [1] }, { label: 'Hidden panel' });
  return <p>hidden</p>;
}

let captured: StateFlipStore | null = null;
function Grab() {
  captured = useContext(StoreContext);
  return null;
}

function Probe() {
  return (
    <StateFlipProvider persist={false} overlay={false}>
      <Grab />
      <StateBoundary id="Cart" empty={<p>Cart is empty</p>} error={<p>Cart failed</p>}>
        <p>2 items</p>
      </StateBoundary>
      <StateBoundary id="Plain" empty={<p>x</p>}>
        <p>content</p>
      </StateBoundary>
      <div data-stateflip-id="Ignorer">
        <Ignorer />
      </div>
      <MarkedWhileLoading />
      <Unmarked />
    </StateFlipProvider>
  );
}

describe('reactions and coverage', () => {
  it('tells components that react from components that ignore a state', async () => {
    render(<Probe />);
    const store = captured!;
    const map = await probeReactions(store, { settle: 5 });
    expect(map.Cart?.empty).toBe('reacts');
    expect(map.Cart?.error).toBe('reacts');
    expect(map.Ignorer?.error).toBe('ignores');
    // A marker that only renders in one state still shows the component reacting to it.
    expect(map.Stats?.loading).toBe('reacts');
    expect(map.Stats?.empty).toBe('unknown');
    expect(map.Hidden?.empty).toBe('unknown');
    // The user's own overrides are untouched afterwards.
    expect(store.getPersistedState().overrides).toEqual({});
  });

  it('restores overrides the user had forced', async () => {
    render(<Probe />);
    const store = captured!;
    act(() => store.setOverride('Cart', 'error'));
    await probeReactions(store, { settle: 5, ids: ['Cart'] });
    expect(store.getPersistedState().overrides).toEqual({ Cart: 'error' });
  });

  it('reports gaps for required states a component ignores', async () => {
    render(<Probe />);
    const store = captured!;
    const map = await probeReactions(store, { settle: 5 });
    const report = buildCoverage(map, store.getSnapshot().components);
    const gap = report.gaps.find((g) => g.id === 'Ignorer');
    expect(gap?.missing).toContain('error');
    expect(report.gaps.find((g) => g.id === 'Cart')).toBeUndefined();
    expect(report.unmeasured).toEqual(['Hidden panel']);
    const markdown = coverageMarkdown(report);
    expect(markdown).toContain('Ignorer');
    expect(markdown).toContain('✗');
  });

  it('names states it could not measure instead of claiming full coverage', () => {
    const report = buildCoverage(
      { Stats: { loading: 'reacts', empty: 'unknown', error: 'unknown' } },
      [
        {
          id: 'Stats',
          label: 'Stats header',
          states: ['success', 'loading', 'empty', 'error'],
          mounted: 1,
        },
      ],
    );
    expect(report.incomplete).toEqual([
      { id: 'Stats', label: 'Stats header', missing: ['empty', 'error'] },
    ]);
    const markdown = coverageMarkdown(report);
    expect(markdown).not.toContain('Every measured component handles');
    expect(markdown).toContain('**Stats header** was not measured for empty and error');
  });

  it('clears reports when the route changes', () => {
    const { rerender } = render(
      <StateFlipProvider persist={false} overlay={false} routeKey="/a">
        <p>a</p>
      </StateFlipProvider>,
    );
    setReport('a11y', { ranAt: 1, context: 'x', issues: [] });
    expect(getReports().a11y).not.toBeNull();
    rerender(
      <StateFlipProvider persist={false} overlay={false} routeKey="/b">
        <p>b</p>
      </StateFlipProvider>,
    );
    expect(getReports().a11y).toBeNull();
    resetReports();
  });
});

describe('overlay workflow panel', () => {
  function shadow() {
    const host = document.querySelector(HOST_TAG)!;
    return within(host.shadowRoot as unknown as HTMLElement);
  }

  it('saves a scenario, resets, and replays it with one click', () => {
    render(
      <StateFlipProvider persist={false} defaultOpen>
        <Grab />
        <StateBoundary id="Cart" empty={<p>Cart is empty</p>}>
          <p>2 items</p>
        </StateBoundary>
      </StateFlipProvider>,
    );
    act(() => {
      captured!.setOverride('Cart', 'empty');
      captured!.setModifier('rtl', true);
    });
    expect(screen.getByText('Cart is empty')).toBeTruthy();

    fireEvent.click(shadow().getByRole('button', { name: 'Save current' }));
    expect(shadow().getByText('RTL + empty')).toBeTruthy();

    act(() => captured!.resetAll());
    expect(screen.getByText('2 items')).toBeTruthy();

    fireEvent.click(shadow().getByRole('button', { name: 'Replay' }));
    expect(screen.getByText('Cart is empty')).toBeTruthy();
    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
  });

  it('runs the accessibility check from the panel', async () => {
    render(
      <StateFlipProvider persist={false} defaultOpen>
        <input type="text" />
      </StateFlipProvider>,
    );
    await act(async () => {
      fireEvent.click(shadow().getByRole('button', { name: 'Run accessibility check' }));
    });
    expect((await shadow().findAllByText(/label/i)).length).toBeGreaterThan(0);
    resetReports();
  });

  it('can hide the panel with overlay={false}', () => {
    render(
      <StateFlipProvider persist={false} overlay={false}>
        <p>hi</p>
      </StateFlipProvider>,
    );
    expect(document.querySelector(HOST_TAG)).toBeNull();
  });
});

describe('plugins', () => {
  it('vite plugin aliases to noop only for production builds', () => {
    const plugin = vitePlugin();
    expect(plugin.config({}, { command: 'serve', mode: 'development' })).toBeUndefined();
    const prod = plugin.config({}, { command: 'build', mode: 'production' })!;
    expect(prod.resolve.alias[0]!.find.test('stateflip')).toBe(true);
    expect(prod.resolve.alias[0]!.find.test('stateflip/noop')).toBe(false);
    expect(prod.resolve.alias[0]!.replacement).toBe('stateflip/noop');
    expect(
      vitePlugin({ strip: true }).config({}, { command: 'serve', mode: 'x' }),
    ).toBeDefined();
  });

  it('next config wrapper leaves dev alone and aliases builds', async () => {
    const wrap = nextConfig({ reactStrictMode: true, webpack: (c: unknown) => c });
    const dev = await wrap('phase-development-server');
    expect(dev.turbopack).toBeUndefined();

    const build = await wrap('phase-production-build');
    expect(build.reactStrictMode).toBe(true);
    expect(build.turbopack.resolveAlias.stateflip).toBe('stateflip/noop');
    const out = build.webpack({ resolve: { alias: { a: 'b' } } }, {});
    expect(out.resolve.alias).toEqual({ a: 'b', stateflip$: 'stateflip/noop' });

    const fromFn = await nextConfig(async () => ({ output: 'export' }))(
      'phase-production-build',
    );
    expect(fromFn.output).toBe('export');
  });

  it('storybook helpers build story parameters', () => {
    expect(stateStory('List', 'empty')).toEqual({
      name: 'Empty',
      parameters: { stateflip: { overrides: { List: 'empty' } } },
    });
    expect(Object.keys(stateStories('List'))).toEqual([
      'Loading',
      'Empty',
      'Error',
      'Partial',
    ]);
    expect(
      scenarioStory('RTL', { modifiers: { rtl: true } }).parameters.stateflip.modifiers,
    ).toEqual({
      rtl: true,
    });
  });

  it('storybook decorator forces the story states without persistence', () => {
    localStorage.setItem('stateflip:v1', 'ignored');
    const Story = () => (
      <StateBoundary id="Cart" empty={<p>Cart is empty</p>}>
        <p>2 items</p>
      </StateBoundary>
    );
    render(
      withStateFlip(Story, {
        parameters: {
          stateflip: { overrides: { Cart: 'empty' }, modifiers: { rtl: true } },
        },
      }),
    );
    expect(screen.getByText('Cart is empty')).toBeTruthy();
    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
    expect(document.querySelector(HOST_TAG)).toBeNull();
  });
});
