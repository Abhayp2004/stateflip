import { decodeState, encodeState, getStorage } from '../core/persistence';
import type { PersistedState } from '../core/types';
import type { Scenario } from './types';

export const SCENARIOS_KEY = 'stateflip:scenarios:v1';
const MAX_SCENARIOS = 50;
const MAX_NAME = 80;

interface StoredScenario {
  id: string;
  name: string;
  createdAt: number;
  code: string;
}

const DATA_NAMES: Record<string, string> = {
  zero: '0 items',
  one: '1 item',
  thousand: '1,000 items',
  nulls: 'null fields',
  emoji: 'emoji',
  longWords: 'long words',
};

/** A readable default name such as "RTL + empty + slow network". */
export function suggestScenarioName(state: PersistedState): string {
  const m = state.modifiers;
  const parts: string[] = [];
  if (m.rtl) parts.push('RTL');
  if (m.longText) parts.push('long text');
  if (m.germanText) parts.push('German text');
  if (m.fontScale !== 1) parts.push(`${Math.round(m.fontScale * 100)}% font`);

  const forced = Object.entries(state.overrides);
  for (const [id, forcedState] of forced) {
    parts.push(forced.length === 1 ? forcedState : `${id} ${forcedState}`);
  }

  if (m.network === 'slow') parts.push('slow network');
  if (m.network === 'fail') parts.push('failing network');
  if (m.networkRules.length > 0) {
    parts.push(
      m.networkRules.length === 1 ? '1 URL rule' : `${m.networkRules.length} URL rules`,
    );
  }
  if (m.dataStress !== 'off') parts.push(DATA_NAMES[m.dataStress] ?? m.dataStress);
  if (m.viewport !== 'full') parts.push(m.viewport);
  if (m.zoom !== 1) parts.push(`${Math.round(m.zoom * 100)}% zoom`);
  if (m.darkMode) parts.push('dark mode');
  if (m.highContrast) parts.push('high contrast');
  if (m.reducedMotion) parts.push('reduced motion');
  if (m.forcedColors) parts.push('forced colors');
  if (m.locale !== 'off') parts.push(m.locale);
  if (m.cpuThrottle !== 1) parts.push(`${m.cpuThrottle}× CPU`);
  return parts.join(' + ') || 'Natural state';
}

function readStored(): StoredScenario[] {
  try {
    const raw = getStorage()?.getItem(SCENARIOS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StoredScenario =>
        !!item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.code === 'string' &&
        Number.isFinite(item.createdAt),
    );
  } catch {
    return [];
  }
}

function writeStored(list: StoredScenario[]) {
  try {
    getStorage()?.setItem(SCENARIOS_KEY, JSON.stringify(list.slice(0, MAX_SCENARIOS)));
  } catch {
    // Storage can be full or blocked. Scenarios are a convenience, so fail quietly.
  }
}

function inflate(list: StoredScenario[]): Scenario[] {
  const out: Scenario[] = [];
  for (const item of list) {
    const state = decodeState(item.code);
    if (state) {
      out.push({ id: item.id, name: item.name, createdAt: item.createdAt, state });
    }
  }
  return out;
}

export function loadScenarios(): Scenario[] {
  return inflate(readStored());
}

/** Saves `state` under `name` (blank names get a suggestion). Reusing a name replaces it. */
export function saveScenario(name: string, state: PersistedState): Scenario[] {
  const clean = name.trim().slice(0, MAX_NAME) || suggestScenarioName(state);
  const entry: StoredScenario = {
    id: `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    name: clean,
    createdAt: Date.now(),
    code: encodeState(state),
  };
  const others = readStored().filter(
    (item) => item.name.toLowerCase() !== clean.toLowerCase(),
  );
  writeStored([entry, ...others]);
  return loadScenarios();
}

export function deleteScenario(id: string): Scenario[] {
  writeStored(readStored().filter((item) => item.id !== id));
  return loadScenarios();
}
