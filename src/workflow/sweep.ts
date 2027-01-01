import type { StateFlipStore } from '../core/store';
import {
  DEFAULT_MODIFIERS,
  FORCED_STATES,
  type Modifiers,
  type PersistedState,
  type UIStateName,
} from '../core/types';
import { buildShareUrl, shareTarget, type ShareTarget } from '../core/persistence';
import { clippedElements, spillingElements } from '../modifiers/layout';
import { runAxeRules, selectorOf } from './a11y';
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

/**
 * The sweep's state rows. `success` comes first: it clears the override so the
 * component's real content is measured, which is the baseline the forced
 * fallbacks are compared against.
 */
export const SWEEP_STATES: readonly UIStateName[] = ['success', ...FORCED_STATES];

/** Row label for the Markdown export. `success` reads as "Real"; everything else is unchanged. */
const MARKDOWN_STATE_LABELS: Partial<Record<UIStateName, string>> = { success: 'Real' };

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

/** Clipped or spilling elements inside the component's marked subtree. */
export function clippedIn(id: string): SweepFinding[] {
  // Scope the scan to the marker: a document-wide scan would spend the whole
  // MAX_CLIPPED guard on scrollable containers elsewhere on the page and report
  // the component as clean. `querySelectorAll` on an element matches only its
  // descendants, so no post-hoc subtree filter is needed.
  const root = document.querySelector(markerSelector(id));
  if (!root) return [];
  const finding = (message: string) => (el: HTMLElement) => ({
    kind: 'overflow' as const,
    selector: selectorOf(el),
    message,
  });
  return [
    ...clippedElements(MAX_CLIPPED, root).map(
      finding('Content is clipped by an overflow rule.'),
    ),
    ...spillingElements(MAX_CLIPPED, root).map(finding('Text spills outside its box.')),
  ];
}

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
  const statesFor = (states: readonly string[]): UIStateName[] =>
    SWEEP_STATES.filter((state) => states.includes(state));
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
            overrides: state === 'success' ? {} : { [entry.id]: state },
            modifiers: presetModifiers(preset),
          });
          await wait(preset.settle ?? settle);
          const marked = document.querySelector(markerSelector(entry.id)) !== null;
          if (marked) measured = true;
          const findings = clippedIn(entry.id);
          if (preset.color) findings.push(...(await contrastIn(entry.id)));
          cells.push({
            componentId: entry.id,
            state,
            preset: preset.id,
            findings,
            ...(marked ? {} : { unmeasured: true }),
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

function cellState(cell: SweepCell): PersistedState {
  const preset = SWEEP_PRESETS.find((item) => item.id === cell.preset);
  return {
    overrides: cell.state === 'success' ? {} : { [cell.componentId]: cell.state },
    modifiers: preset ? presetModifiers(preset) : { ...DEFAULT_MODIFIERS },
  };
}

/** A share link that reproduces one cell's exact combination. */
export function cellShareUrl(cell: SweepCell, href: string): string {
  return buildShareUrl(href, cellState(cell));
}

/** Like {@link cellShareUrl}, but a portable path when `href` is a local dev host. */
export function cellShareTarget(cell: SweepCell, href: string): ShareTarget {
  return shareTarget(href, cellState(cell));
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
      if (cell.unmeasured) return '?';
      return cell.findings.length === 0 ? '·' : `⚠${cell.findings.length}`;
    });
    const stateLabel = MARKDOWN_STATE_LABELS[state as UIStateName] ?? state;
    lines.push(`| ${id} | ${stateLabel} | ${marks.join(' | ')} |`);
  }

  lines.push('', '⚠n problems · `·` clean · `–` not run · `?` not measured', '');

  const failing = report.cells.filter((cell) => cell.findings.length > 0);
  if (failing.length === 0) {
    lines.push(
      report.cells.some((cell) => cell.unmeasured)
        ? 'No problems found in any measured combination.'
        : 'No problems found in any combination.',
    );
  } else {
    lines.push('## Findings', '');
    for (const cell of failing) {
      const label = presets.find((p) => p.id === cell.preset)?.label ?? cell.preset;
      const stateLabel = MARKDOWN_STATE_LABELS[cell.state] ?? cell.state;
      lines.push(`### ${cell.componentId} · ${stateLabel} · ${label}`, '');
      if (href) {
        const target = cellShareTarget(cell, href);
        lines.push(
          target.relative
            ? `Reproduce: \`${target.value}\` (paste after your dev URL)`
            : `[Reproduce](${target.value})`,
          '',
        );
      }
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
