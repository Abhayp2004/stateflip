import type { PersistedState } from '../core/types';
import type { A11yImpact, A11yIssue, A11yKind, A11yReport } from './types';

const AXE_RULES = [
  'color-contrast',
  'label',
  'button-name',
  'link-name',
  'image-alt',
  'input-button-name',
  'select-name',
  'aria-input-field-name',
  'aria-dialog-name',
  'scrollable-region-focusable',
  'nested-interactive',
];

const KIND_BY_RULE: Record<string, A11yKind> = {
  'color-contrast': 'contrast',
  label: 'label',
  'button-name': 'label',
  'link-name': 'label',
  'image-alt': 'label',
  'input-button-name': 'label',
  'select-name': 'label',
  'aria-input-field-name': 'label',
  'aria-dialog-name': 'label',
  tabindex: 'focus-order',
  'scrollable-region-focusable': 'focus-order',
};

const MAX_PER_RULE = 8;
const MAX_FOCUS_PROBES = 60;

const FOCUSABLE =
  'a[href], area[href], button, input:not([type="hidden"]), select, textarea, summary, ' +
  '[contenteditable=""], [contenteditable="true"], [tabindex]';
const IGNORED = 'stateflip-root, [data-stateflip-ignore]';

function isVisible(el: Element): boolean {
  for (let node: Element | null = el; node; node = node.parentElement) {
    if (node.hasAttribute('hidden')) return false;
    if (getComputedStyle(node).display === 'none') return false;
  }
  return getComputedStyle(el).visibility !== 'hidden';
}

/** Short, readable path to an element for the report. */
export function selectorOf(el: Element): string {
  const parts: string[] = [];
  for (let node: Element | null = el; node && node !== document.body;) {
    let part = node.tagName.toLowerCase();
    if (node.id) {
      parts.unshift(`${part}#${node.id}`);
      break;
    }
    const mark = node.getAttribute('data-stateflip-id');
    if (mark) {
      parts.unshift(`${part}[data-stateflip-id="${mark}"]`);
      break;
    }
    const parent: Element | null = node.parentElement;
    if (parent) {
      const same = Array.from(parent.children).filter((c) => c.tagName === node!.tagName);
      if (same.length > 1) part += `:nth-of-type(${same.indexOf(node) + 1})`;
    }
    parts.unshift(part);
    node = parent;
    if (parts.length >= 4) break;
  }
  return parts.join(' > ');
}

/** Elements a keyboard user can reach with Tab, in tab order. */
export function tabbables(root: ParentNode = document): HTMLElement[] {
  const found = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) =>
      !el.closest(IGNORED) &&
      !(el as HTMLButtonElement).disabled &&
      el.tabIndex >= 0 &&
      isVisible(el),
  );
  const positive = found
    .filter((el) => el.tabIndex > 0)
    .sort((a, b) => a.tabIndex - b.tabIndex);
  return [...positive, ...found.filter((el) => el.tabIndex === 0)];
}

/** Heuristic focus-order checks: positive tabindex, and focus jumping up the same column. */
export function checkFocusOrder(root: ParentNode = document): A11yIssue[] {
  const list = tabbables(root);
  const issues: A11yIssue[] = [];

  for (const el of list) {
    if (el.tabIndex > 0) {
      issues.push({
        rule: 'stateflip-focus-order',
        kind: 'focus-order',
        impact: 'moderate',
        message: `tabindex="${el.tabIndex}" overrides the natural tab order.`,
        selector: selectorOf(el),
      });
    }
  }

  for (let i = 1; i < list.length && issues.length < 12; i++) {
    const a = list[i - 1]!.getBoundingClientRect();
    const b = list[i]!.getBoundingClientRect();
    if (a.width === 0 || b.width === 0) continue;
    const sameColumn = b.left < a.right && b.right > a.left;
    if (sameColumn && b.bottom <= a.top - 8) {
      issues.push({
        rule: 'stateflip-focus-order',
        kind: 'focus-order',
        impact: 'moderate',
        message: `Focus jumps up the page from "${nameOf(list[i - 1]!)}" to "${nameOf(list[i]!)}".`,
        selector: selectorOf(list[i]!),
      });
    }
  }
  return issues;
}

function nameOf(el: Element): string {
  const text =
    el.getAttribute('aria-label') || el.textContent?.trim() || el.getAttribute('name');
  return (text || el.tagName.toLowerCase()).slice(0, 32);
}

function tabEvent(shiftKey: boolean): KeyboardEvent {
  return new KeyboardEvent('keydown', {
    key: 'Tab',
    code: 'Tab',
    shiftKey,
    bubbles: true,
    cancelable: true,
  });
}

/**
 * Keyboard-trap heuristics. A browser does not tell us where Tab goes, so we look for the two
 * usual causes: handlers that cancel Tab outside a dialog, and focus being pulled back when
 * moving to the next control. Focus moves briefly while this runs, then is restored.
 */
export function checkKeyboardTraps(root: ParentNode = document): A11yIssue[] {
  const issues: A11yIssue[] = [];

  for (const modal of root.querySelectorAll('[aria-modal="true"], dialog[open]')) {
    if (modal.closest(IGNORED) || !isVisible(modal)) continue;
    if (tabbables(modal).length === 0) {
      issues.push({
        rule: 'stateflip-keyboard-trap',
        kind: 'keyboard-trap',
        impact: 'serious',
        message:
          'An open dialog has no focusable control, so keyboard users cannot use or close it.',
        selector: selectorOf(modal),
      });
    }
  }

  const list = tabbables(root).slice(0, MAX_FOCUS_PROBES);
  const previous = document.activeElement;

  for (let i = 0; i < list.length && issues.length < 12; i++) {
    const el = list[i]!;
    el.focus();
    if (document.activeElement !== el) continue;

    const inDialog = el.closest(
      '[role="dialog"], [role="alertdialog"], [aria-modal="true"], dialog',
    );
    if (!inDialog) {
      const forward = !el.dispatchEvent(tabEvent(false));
      const backward = !el.dispatchEvent(tabEvent(true));
      if (forward || backward) {
        issues.push({
          rule: 'stateflip-keyboard-trap',
          kind: 'keyboard-trap',
          impact: 'serious',
          message: `Tab is cancelled on "${nameOf(el)}", so keyboard users may not be able to move ${forward && backward ? 'either way' : forward ? 'forward' : 'back'}.`,
          selector: selectorOf(el),
        });
        continue;
      }
    }

    const next = list[i + 1];
    if (next) {
      next.focus();
      if (document.activeElement !== next) {
        issues.push({
          rule: 'stateflip-keyboard-trap',
          kind: 'keyboard-trap',
          impact: 'serious',
          message: `Focus is pulled back to "${nameOf(document.activeElement ?? el)}" when moving to "${nameOf(next)}".`,
          selector: selectorOf(el),
        });
      }
    }
  }

  if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
  else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  return issues;
}

/** Describes what is forced, so a report says which state it was taken under. */
export function describeForced(state: PersistedState): string {
  const forced = Object.entries(state.overrides).map(([id, s]) => `${id}: ${s}`);
  return forced.length > 0 ? forced.join(', ') : 'no forced component state';
}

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

interface AxeModule {
  run(context: unknown, options: unknown): Promise<{ violations: AxeViolation[] }>;
}

async function loadAxe(): Promise<AxeModule | null> {
  try {
    const mod = (await import('axe-core')) as unknown as {
      default?: AxeModule;
    } & AxeModule;
    return mod.default ?? mod;
  } catch {
    return null;
  }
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

function impactOf(value: string | null | undefined): A11yImpact {
  return value === 'minor' || value === 'serious' || value === 'critical'
    ? value
    : 'moderate';
}

/**
 * Runs axe-core (rule-based, no AI) plus StateFlip's focus-order and keyboard-trap heuristics
 * on the page as it looks right now, with whatever states are currently forced.
 */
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
