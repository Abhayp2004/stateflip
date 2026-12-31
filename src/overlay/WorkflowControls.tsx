import { useRef, useState, useSyncExternalStore } from 'react';
import { isEmptyState } from '../core/persistence';
import type { StateFlipStore } from '../core/store';
import {
  FORCED_STATES,
  type ForcedState,
  type PersistedState,
  type UIStateName,
} from '../core/types';
import { runA11yCheck } from '../workflow/a11y';
import { buildCoverage, coverageMarkdown, coversRequired } from '../workflow/coverage';
import { probeReactions } from '../workflow/reactions';
import { getReports, setReport, subscribeReports } from '../workflow/reports';
import {
  deleteScenario,
  loadScenarios,
  saveScenario,
  suggestScenarioName,
} from '../workflow/scenarios';
import { snippetFor, type SnippetTarget } from '../workflow/snippets';
import {
  cellShareTarget,
  presetModifiers,
  runSweep,
  sweepMarkdown,
  SWEEP_PRESETS,
} from '../workflow/sweep';
import type { A11yKind, PresetId, Reaction, Scenario, SweepCell, SweepReport } from '../workflow/types';
import { copyText } from './clipboard';
import { findSelectorBox, type Box } from './highlight';

const STATE_LABELS: Record<UIStateName, string> = {
  success: 'Real',
  loading: 'Loading',
  empty: 'Empty',
  error: 'Error',
  partial: 'Partial',
};

const KIND_LABELS: Record<A11yKind, string> = {
  contrast: 'Contrast',
  label: 'Label',
  'focus-order': 'Focus order',
  'keyboard-trap': 'Keyboard',
  other: 'Other',
};

const TARGET_LABELS: Record<SnippetTarget, string> = {
  playwright: 'Playwright test',
  cypress: 'Cypress test',
  storybook: 'Storybook story',
};

const REACTION_MARK: Record<Reaction, { mark: string; label: string }> = {
  reacts: { mark: '✓', label: 'reacts' },
  ignores: { mark: '✗', label: 'ignores' },
  unknown: { mark: '?', label: 'not measured' },
};

type Busy = 'a11y' | 'probe' | 'coverage' | 'sweep' | null;

export function WorkflowControls({
  store,
  uid,
  onHighlight,
}: {
  store: StateFlipStore;
  uid: string;
  onHighlight: (box: Box | null) => void;
}) {
  const snap = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );
  const reports = useSyncExternalStore(subscribeReports, getReports, getReports);
  const [scenarios, setScenarios] = useState<Scenario[]>(loadScenarios);
  const [name, setName] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState<Busy>(null);
  const [probeState, setProbeState] = useState<ForcedState>('empty');
  const [manual, setManual] = useState<{ label: string; text: string } | null>(null);

  const current: PersistedState = {
    overrides: snap.overrides,
    modifiers: snap.modifiers,
  };
  const nothingForced = isEmptyState(current);
  const suggested = suggestScenarioName(current);

  const copy = async (label: string, text: string, statusOverride?: string) => {
    const ok = await copyText(text);
    setManual(ok ? null : { label, text });
    setStatus(ok ? (statusOverride ?? `${label} copied`) : 'Copy the text below');
  };

  const exportScenario = (target: SnippetTarget, scenario: Scenario) =>
    copy(TARGET_LABELS[target], snippetFor(target, scenario, window.location.href));

  const save = (event: { preventDefault(): void }) => {
    event.preventDefault();
    if (nothingForced) return;
    setScenarios(saveScenario(name, current));
    setName('');
    setStatus('Scenario saved');
  };

  const runA11y = async () => {
    setBusy('a11y');
    try {
      setReport('a11y', await runA11yCheck(store.getPersistedState()));
    } finally {
      setBusy(null);
    }
  };

  const showOutlines = async () => {
    setBusy('probe');
    try {
      const map = await probeReactions(store, { states: [probeState] });
      setReport('reactions', { state: probeState, map });
    } finally {
      setBusy(null);
    }
  };

  const runCoverage = async () => {
    setBusy('coverage');
    try {
      const map = await probeReactions(store, {
        onProgress: (done, total) => setStatus(`Checked ${done} of ${total}`),
      });
      setReport('coverage', buildCoverage(map, store.getSnapshot().components));
      setReport('reactions', { state: probeState, map });
      setStatus('Coverage report ready');
    } finally {
      setBusy(null);
    }
  };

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
      // A sweep can run for a minute. If the page navigated meanwhile, the swept
      // components are gone and their cells would be dead links, so drop the report.
      const mounted = new Set(store.getSnapshot().components.map((entry) => entry.id));
      const stillHere = report.cells.some((cell) => mounted.has(cell.componentId));
      if (report.cells.length > 0 && !stillHere) {
        setStatus('Sweep discarded: those components are no longer on the page');
        return;
      }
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
      overrides: cell.state === 'success' ? {} : { [cell.componentId]: cell.state },
      modifiers: presetModifiers(preset),
    });
    setStatus(`Applied ${cell.componentId} · ${cell.state} · ${preset.label}`);
  };

  const adHoc: Scenario = {
    id: 'current',
    name: name.trim() || suggested,
    createdAt: 0,
    state: current,
  };
  const a11y = reports.a11y;
  const coverage = reports.coverage;
  const sweep = reports.sweep;

  return (
    <>
      <section className="section" aria-labelledby={`${uid}-scenarios`}>
        <h2 className="section-title" id={`${uid}-scenarios`}>
          <span>Scenarios</span>
          <span>{scenarios.length}</span>
        </h2>
        <form className="rule" onSubmit={save}>
          <label className="sr-only" htmlFor={`${uid}-scenario-name`}>
            Scenario name
          </label>
          <input
            id={`${uid}-scenario-name`}
            type="text"
            placeholder={suggested}
            value={name}
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
          />
          <button type="submit" className="btn btn-sm" disabled={nothingForced}>
            Save current
          </button>
        </form>
        <div className="actions">
          <span className="hint">Export current:</span>
          {(['playwright', 'cypress', 'storybook'] as const).map((target) => (
            <button
              key={target}
              type="button"
              className="btn btn-sm"
              disabled={nothingForced}
              onClick={() => exportScenario(target, adHoc)}
            >
              {target === 'storybook' ? 'Story' : TARGET_LABELS[target].split(' ')[0]}
            </button>
          ))}
        </div>
        {scenarios.length === 0 ? (
          <p className="empty">
            Save a combination such as &quot;RTL + empty + slow network&quot; and replay
            it with one click.
          </p>
        ) : (
          <ul className="list scenarios">
            {scenarios.map((scenario) => (
              <li className="comp" key={scenario.id}>
                <div className="comp-head">
                  <span className="comp-label">{scenario.name}</span>
                </div>
                <div className="actions">
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => {
                      store.hydrate(scenario.state);
                      setStatus(`Replayed ${scenario.name}`);
                    }}
                  >
                    Replay
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    aria-label={`Copy ${scenario.name} as a Playwright test`}
                    onClick={() => exportScenario('playwright', scenario)}
                  >
                    Playwright
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    aria-label={`Copy ${scenario.name} as a Cypress test`}
                    onClick={() => exportScenario('cypress', scenario)}
                  >
                    Cypress
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    aria-label={`Copy ${scenario.name} as a Storybook story`}
                    onClick={() => exportScenario('storybook', scenario)}
                  >
                    Story
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Delete scenario ${scenario.name}`}
                    onClick={() => setScenarios(deleteScenario(scenario.id))}
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="section" aria-labelledby={`${uid}-a11y`}>
        <h2 className="section-title" id={`${uid}-a11y`}>
          <span>Accessibility</span>
        </h2>
        <p className="hint">
          Runs axe-core on the page with the current states forced, plus focus-order and
          keyboard-trap checks. Rule-based, no AI. The keyboard checks move focus briefly.
        </p>
        <div className="actions">
          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={busy !== null}
            onClick={runA11y}
          >
            {busy === 'a11y' ? 'Checking…' : 'Run accessibility check'}
          </button>
        </div>
        {a11y?.error && (
          <p className="hint" role="alert">
            {a11y.error}
          </p>
        )}
        {a11y && !a11y.error && (
          <>
            <p className="hint" role="status">
              {a11y.issues.length === 0
                ? 'No issues found'
                : `${a11y.issues.length} ${a11y.issues.length === 1 ? 'issue' : 'issues'}`}{' '}
              · {a11y.context}
            </p>
            <ul className="issues">
              {a11y.issues.map((issue, index) => (
                <li
                  key={`${issue.rule}-${issue.selector}-${index}`}
                  tabIndex={0}
                  onMouseEnter={() => onHighlight(findSelectorBox(issue.selector))}
                  onMouseLeave={() => onHighlight(null)}
                  onFocus={() => onHighlight(findSelectorBox(issue.selector))}
                  onBlur={() => onHighlight(null)}
                >
                  <span className="chip" data-impact={issue.impact}>
                    {KIND_LABELS[issue.kind]}
                  </span>
                  {issue.message}
                  <code>{issue.selector}</code>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="section" aria-labelledby={`${uid}-reactions`}>
        <h2 className="section-title" id={`${uid}-reactions`}>
          <span>Reactions and coverage</span>
        </h2>
        <p className="hint">
          Forces each state on each component and checks whether its output changes.
          Components need a <code>data-stateflip-id</code> element (StateBoundary adds
          one).
        </p>
        <div className="row">
          <span className="row-label">
            Outline components for
            <small>Green reacts, red dashed ignores</small>
          </span>
          <select
            className="select"
            aria-label="State to outline"
            value={probeState}
            onChange={(event) => setProbeState(event.target.value as ForcedState)}
          >
            {FORCED_STATES.map((state) => (
              <option key={state} value={state}>
                {STATE_LABELS[state]}
              </option>
            ))}
          </select>
        </div>
        <div className="actions">
          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={busy !== null}
            onClick={showOutlines}
          >
            {busy === 'probe' ? 'Checking…' : 'Show outlines'}
          </button>
          <button
            type="button"
            className="btn btn-sm"
            disabled={!reports.reactions}
            onClick={() => setReport('reactions', null)}
          >
            Clear outlines
          </button>
          <button
            type="button"
            className="btn btn-sm"
            disabled={busy !== null}
            onClick={runCoverage}
          >
            {busy === 'coverage' ? 'Checking…' : 'Run coverage report'}
          </button>
        </div>
        {coverage && (
          <>
            <table className="coverage">
              <thead>
                <tr>
                  <th scope="col">Component</th>
                  {FORCED_STATES.map((state) => (
                    <th scope="col" key={state}>
                      {STATE_LABELS[state]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {coverage.rows.map((row) => (
                  <tr key={row.id}>
                    <th scope="row">{row.label}</th>
                    {FORCED_STATES.map((state) => {
                      if (!row.offered.includes(state)) {
                        return (
                          <td key={state}>
                            <span role="img" aria-label="not offered">
                              –
                            </span>
                          </td>
                        );
                      }
                      const reaction = row.reactions[state] ?? 'unknown';
                      return (
                        <td key={state} data-reaction={reaction}>
                          <span role="img" aria-label={REACTION_MARK[reaction].label}>
                            {REACTION_MARK[reaction].mark}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            {coversRequired(coverage) && (
              <p className="hint">Every measured component handles empty and error.</p>
            )}
            {coverage.gaps.length > 0 && (
              <ul className="issues">
                {coverage.gaps.map((gap) => (
                  <li key={gap.id}>
                    <strong>{gap.label}</strong> ignores {gap.missing.join(' and ')}
                  </li>
                ))}
              </ul>
            )}
            {coverage.incomplete.map((item) => (
              <p className="hint" key={item.id}>
                {item.label} was not measured for {item.missing.join(' and ')}. Keep its{' '}
                <code>data-stateflip-id</code> element in every state.
              </p>
            ))}
            {coverage.unmeasured.length > 0 && (
              <p className="hint">
                Not measured, no <code>data-stateflip-id</code>:{' '}
                {coverage.unmeasured.join(', ')}
              </p>
            )}
            <div className="actions">
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => copy('Coverage report', coverageMarkdown(coverage))}
              >
                Copy report
              </button>
            </div>
          </>
        )}
      </section>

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

      <p className="status" aria-live="polite">
        {status}
      </p>
      {manual && (
        <div className="share-fallback">
          <label className="sr-only" htmlFor={`${uid}-manual`}>
            {manual.label}
          </label>
          <textarea
            id={`${uid}-manual`}
            className="snippet"
            readOnly
            rows={8}
            value={manual.text}
            onFocus={(event) => event.target.select()}
          />
          <button
            type="button"
            className="icon-btn"
            aria-label={`Dismiss ${manual.label}`}
            onClick={() => setManual(null)}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
      )}
    </>
  );
}

function Matrix({
  report,
  onApply,
  onCopy,
}: {
  report: SweepReport;
  onApply: (cell: SweepCell) => void;
  onCopy: (label: string, text: string, statusOverride?: string) => void;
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
                <th scope="rowgroup" colSpan={presets.length + 1}>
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
                    const result = cell.unmeasured
                      ? 'not measured'
                      : count === 0
                        ? 'no problems'
                        : `${count} ${count === 1 ? 'problem' : 'problems'}`;
                    return (
                      <td key={preset.id} data-problems={count > 0}>
                        <button
                          type="button"
                          aria-label={`${id}, ${state}, ${preset.label}: ${result}. Apply to the page.`}
                          onClick={() => onApply(cell)}
                        >
                          {cell.unmeasured ? '?' : count === 0 ? '·' : `⚠${count}`}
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
      {report.cells.some((cell) => cell.unmeasured) && (
        <p className="hint">
          ? means not measured: no <code>data-stateflip-id</code> element was on screen in
          that state.
        </p>
      )}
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
            if (!first) return;
            const target = cellShareTarget(first, window.location.href);
            onCopy(
              'Share link',
              target.value,
              target.relative ? 'Path copied — paste after your own dev URL' : 'Link copied',
            );
          }}
        >
          Copy first failure link
        </button>
      </div>
    </>
  );
}
