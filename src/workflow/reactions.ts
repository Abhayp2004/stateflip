import type { StateFlipStore } from '../core/store';
import { FORCED_STATES, type ForcedState } from '../core/types';
import type { ReactionMap } from './types';

export interface ProbeOptions {
  /** Only these states are tried. Default: loading, empty, error, partial. */
  states?: readonly ForcedState[];
  /** Only these component ids are probed. Default: every mounted component. */
  ids?: readonly string[];
  /** Milliseconds to let React re-render after each change. Default 60. */
  settle?: number;
  onProgress?: (done: number, total: number) => void;
}

function escapeAttr(value: string): string {
  return value.replace(/["\\]/g, '\\$&');
}

/** Rendered markup of every element marked for `id`, or null when none is on screen. */
function markupOf(id: string): string | null {
  const nodes = document.querySelectorAll(`[data-stateflip-id="${escapeAttr(id)}"]`);
  if (nodes.length === 0) return null;
  return Array.from(nodes, (node) => node.innerHTML).join('\u0000');
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Forces each state on each component, one at a time, and records whether the rendered
 * output changed. A component that keeps rendering the same thing for `empty` or `error`
 * is ignoring that state. The user's own forced states are restored afterwards.
 *
 * Components need a `data-stateflip-id` element (StateBoundary adds one) to be measured.
 */
export async function probeReactions(
  store: StateFlipStore,
  options: ProbeOptions = {},
): Promise<ReactionMap> {
  const states = options.states ?? FORCED_STATES;
  const settle = options.settle ?? 60;
  const entries = store
    .getSnapshot()
    .components.filter((entry) => !options.ids || options.ids.includes(entry.id));
  const saved = { ...store.getPersistedState().overrides };
  const map: ReactionMap = {};
  let done = 0;

  for (const entry of entries) {
    const row: ReactionMap[string] = (map[entry.id] = {});
    const probed = states.filter((state) => entry.states.includes(state));

    store.setOverride(entry.id, null);
    await wait(settle);
    const natural = markupOf(entry.id);
    for (const state of probed) {
      store.setOverride(entry.id, state);
      await wait(settle);
      const forced = markupOf(entry.id);
      // The marker appearing or disappearing counts as a reaction; absent in both is unmeasurable.
      if (natural === null && forced === null) row[state] = 'unknown';
      else row[state] = forced !== natural ? 'reacts' : 'ignores';
    }
    store.setOverride(entry.id, saved[entry.id] ?? null);
    options.onProgress?.(++done, entries.length);
  }

  await wait(settle);
  return map;
}
