import type { StateFlipStore } from '../core/store';
import {
  DEFAULT_MODIFIERS,
  FORCED_STATES,
  type ForcedState,
  type Modifiers,
} from '../core/types';
import { clippedElements } from '../modifiers/layout';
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
          const findings = clippedIn(entry.id);
          if (preset.color) findings.push(...(await contrastIn(entry.id)));
          cells.push({ componentId: entry.id, state, preset: preset.id, findings });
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
