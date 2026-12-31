import { FORCED_STATES, type ComponentEntry, type ForcedState } from '../core/types';
import type { CoverageGap, CoverageReport, CoverageRow, ReactionMap } from './types';

/** States every data-driven component should handle. */
const REQUIRED: readonly ForcedState[] = ['empty', 'error'];

/** Turns a reaction map into a report of components that never handle empty or error. */
export function buildCoverage(
  map: ReactionMap,
  components: readonly ComponentEntry[],
  now = Date.now(),
): CoverageReport {
  const rows: CoverageRow[] = [];
  const gaps: CoverageGap[] = [];
  const unmeasured: string[] = [];
  const incomplete: CoverageGap[] = [];

  for (const entry of components) {
    const reactions = map[entry.id] ?? {};
    const offered = FORCED_STATES.filter((state) => entry.states.includes(state));
    rows.push({ id: entry.id, label: entry.label, offered, reactions });

    if (offered.length > 0 && offered.every((state) => reactions[state] === 'unknown')) {
      unmeasured.push(entry.label);
      continue;
    }
    const unknown = offered.filter((state) => (reactions[state] ?? 'unknown') === 'unknown');
    if (unknown.length > 0) {
      incomplete.push({ id: entry.id, label: entry.label, missing: unknown });
    }
    const missing = REQUIRED.filter(
      (state) => offered.includes(state) && reactions[state] === 'ignores',
    );
    if (missing.length > 0) gaps.push({ id: entry.id, label: entry.label, missing });
  }
  return { ranAt: now, rows, gaps, unmeasured, incomplete };
}

/** False when a required state is ignored, or was never measured. */
export function coversRequired(report: CoverageReport): boolean {
  return (
    report.gaps.length === 0 &&
    !report.incomplete.some((item) => item.missing.some((s) => REQUIRED.includes(s)))
  );
}

const MARK = { reacts: '✓', ignores: '✗', unknown: '?' } as const;

/** Markdown version of the report, for pull requests and issues. */
export function coverageMarkdown(report: CoverageReport): string {
  const lines = [
    '# StateFlip state coverage',
    '',
    '| Component | Loading | Empty | Error | Partial |',
    '| --- | :-: | :-: | :-: | :-: |',
  ];
  for (const row of report.rows) {
    const cells = FORCED_STATES.map((state) =>
      row.offered.includes(state) ? MARK[row.reactions[state] ?? 'unknown'] : '–',
    );
    lines.push(`| ${row.label} | ${cells.join(' | ')} |`);
  }
  lines.push('', '✓ reacts · ✗ ignores · ? not measured · – not offered', '');
  if (coversRequired(report)) {
    lines.push('Every measured component handles empty and error.');
  } else if (report.gaps.length > 0) {
    lines.push('## Gaps', '');
    for (const gap of report.gaps) {
      lines.push(`- **${gap.label}** ignores ${gap.missing.join(' and ')}`);
    }
  }
  for (const item of report.incomplete) {
    lines.push(
      '',
      `**${item.label}** was not measured for ${item.missing.join(' and ')}: its \`data-stateflip-id\` element is missing in those states.`,
    );
  }
  if (report.unmeasured.length > 0) {
    lines.push(
      '',
      `Not measured (add \`data-stateflip-id\`): ${report.unmeasured.join(', ')}`,
    );
  }
  return lines.join('\n');
}
