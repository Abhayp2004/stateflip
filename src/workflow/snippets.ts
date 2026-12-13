import { buildShareUrl } from '../core/persistence';
import { DEFAULT_MODIFIERS, type Modifiers } from '../core/types';
import type { Scenario } from './types';

export type SnippetTarget = 'playwright' | 'cypress' | 'storybook';

/** Path, query and hash of the share link, so the test works with any baseURL. */
function scenarioPath(scenario: Scenario, href: string): string {
  const url = new URL(buildShareUrl(href, scenario.state));
  return `${url.pathname}${url.search}${url.hash}`;
}

function forcedIds(scenario: Scenario): string[] {
  return Object.keys(scenario.state.overrides);
}

export function playwrightSnippet(scenario: Scenario, href: string): string {
  const path = scenarioPath(scenario, href);
  const checks = forcedIds(scenario).map(
    (id) =>
      `  await expect(page.locator(${JSON.stringify(`[data-stateflip-id="${id}"]`)})).toBeVisible();`,
  );
  return [
    `import { test, expect } from '@playwright/test';`,
    '',
    '// Run against a dev server where <StateFlipProvider> is enabled.',
    `test(${JSON.stringify(scenario.name)}, async ({ page }) => {`,
    `  await page.goto(${JSON.stringify(path)}); // uses baseURL from your Playwright config`,
    ...checks,
    '  await expect(page).toHaveScreenshot();',
    '});',
    '',
  ].join('\n');
}

export function cypressSnippet(scenario: Scenario, href: string): string {
  const path = scenarioPath(scenario, href);
  const checks = forcedIds(scenario).map(
    (id) =>
      // StateBoundary's marker is `display: contents`, which Cypress always reports as hidden.
      `    cy.get(${JSON.stringify(`[data-stateflip-id="${id}"]`)}).children().first().should('be.visible');`,
  );
  return [
    '// Run against a dev server where <StateFlipProvider> is enabled.',
    `describe('StateFlip scenarios', () => {`,
    `  it(${JSON.stringify(scenario.name)}, () => {`,
    `    cy.visit(${JSON.stringify(path)}); // uses baseUrl from your Cypress config`,
    ...checks,
    `    cy.screenshot(${JSON.stringify(slug(scenario.name))});`,
    '  });',
    '});',
    '',
  ].join('\n');
}

function slug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'scenario'
  );
}

function identifier(name: string): string {
  const words = name
    .replace(/[^A-Za-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  const joined = words.map((w) => w[0]!.toUpperCase() + w.slice(1)).join('');
  if (!joined) return 'Scenario';
  return /^[A-Za-z]/.test(joined) ? joined : `Scenario${joined}`;
}

/** Only the modifiers that differ from the defaults, for compact story parameters. */
export function modifierDiff(modifiers: Modifiers): Partial<Modifiers> {
  const diff: Record<string, unknown> = {};
  for (const key of Object.keys(DEFAULT_MODIFIERS) as (keyof Modifiers)[]) {
    if (JSON.stringify(modifiers[key]) !== JSON.stringify(DEFAULT_MODIFIERS[key])) {
      diff[key] = modifiers[key];
    }
  }
  return diff as Partial<Modifiers>;
}

export function storybookSnippet(scenario: Scenario): string {
  const parameters = {
    overrides: scenario.state.overrides,
    modifiers: modifierDiff(scenario.state.modifiers),
  };
  const body = JSON.stringify({ stateflip: parameters }, null, 2).replace(/\n/g, '\n  ');
  return [
    `import type { StoryObj } from '@storybook/react';`,
    '',
    `// Add to a *.stories file. Needs decorators: [withStateFlip] from 'stateflip/storybook'.`,
    `export const ${identifier(scenario.name)}: StoryObj = {`,
    `  name: ${JSON.stringify(scenario.name)},`,
    `  parameters: ${body},`,
    '};',
    '',
  ].join('\n');
}

export function snippetFor(
  target: SnippetTarget,
  scenario: Scenario,
  href: string,
): string {
  if (target === 'playwright') return playwrightSnippet(scenario, href);
  if (target === 'cypress') return cypressSnippet(scenario, href);
  return storybookSnippet(scenario);
}
