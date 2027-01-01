import type { ForcedState, PersistedState, UIStateName } from '../core/types';

export type A11yKind = 'contrast' | 'label' | 'focus-order' | 'keyboard-trap' | 'other';
export type A11yImpact = 'minor' | 'moderate' | 'serious' | 'critical';

export interface A11yIssue {
  /** axe rule id, or a StateFlip check id such as `stateflip-focus-order`. */
  rule: string;
  kind: A11yKind;
  impact: A11yImpact;
  message: string;
  /** CSS-ish path to the element, safe to pass to `document.querySelector` for axe results. */
  selector: string;
}

export interface A11yReport {
  ranAt: number;
  /** What was forced while the check ran, e.g. "UserList: empty". */
  context: string;
  issues: A11yIssue[];
  /** Set when the check could not run (for example `axe-core` is not installed). */
  error?: string;
}

/** `reacts`: the component's DOM changed when the state was forced. `ignores`: it did not. */
export type Reaction = 'reacts' | 'ignores' | 'unknown';
export type ReactionMap = Record<string, Partial<Record<ForcedState, Reaction>>>;

export interface CoverageRow {
  id: string;
  label: string;
  /** States the component offers in the overlay. */
  offered: ForcedState[];
  reactions: Partial<Record<ForcedState, Reaction>>;
}

export interface CoverageGap {
  id: string;
  label: string;
  /** Required states (empty, error) the component ignores, or offered states not measured. */
  missing: ForcedState[];
}

export interface CoverageReport {
  ranAt: number;
  rows: CoverageRow[];
  gaps: CoverageGap[];
  /** Labels of components with no `data-stateflip-id` element on screen in any state. */
  unmeasured: string[];
  /** Components measured in some states only; `missing` lists the ones that weren't. */
  incomplete: CoverageGap[];
}

export interface Scenario {
  id: string;
  name: string;
  createdAt: number;
  state: PersistedState;
}

export type PresetId = 'rtl' | 'fontScale' | 'viewport' | 'longText' | 'darkMode';

export interface SweepFinding {
  kind: 'overflow' | 'contrast';
  /** CSS-ish path to the element, for pointing at it on the page. */
  selector: string;
  message: string;
}

export interface SweepCell {
  componentId: string;
  /** `success` means the override was cleared, so the cell shows real content. */
  state: UIStateName;
  preset: PresetId;
  findings: SweepFinding[];
  /** No `data-stateflip-id` was on screen for this cell, so empty findings mean nothing. */
  unmeasured?: boolean;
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
