import type { ForcedState } from '../core/types';
import type { A11yReport, CoverageReport, ReactionMap, SweepReport } from './types';

export interface ReactionView {
  state: ForcedState;
  map: ReactionMap;
}

export interface Reports {
  a11y: A11yReport | null;
  reactions: ReactionView | null;
  coverage: CoverageReport | null;
  sweep: SweepReport | null;
}

const EMPTY: Reports = { a11y: null, reactions: null, coverage: null, sweep: null };

let current: Reports = EMPTY;
const listeners = new Set<() => void>();

export function getReports(): Reports {
  return current;
}

export function subscribeReports(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setReport<K extends keyof Reports>(key: K, value: Reports[K]) {
  current = { ...current, [key]: value };
  listeners.forEach((listener) => listener());
}

/** Drops every report. Called on route changes, because results belong to one screen. */
export function resetReports() {
  if (current === EMPTY) return;
  current = EMPTY;
  listeners.forEach((listener) => listener());
}
