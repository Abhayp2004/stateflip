import { beforeEach, describe, expect, it } from 'vitest';
import { clippedElements } from '../src/modifiers/layout';
import { runAxeRules } from '../src/workflow/a11y';

// `cleanup()` in tests/setup.ts only unmounts Testing Library trees; elements appended
// to document.body by hand survive between `it` blocks and would leak into later tests.
beforeEach(() => {
  document.body.innerHTML = '';
});

/** jsdom has no layout, so clipping is simulated by stubbing scroll/client metrics. */
function addClipped(attrs: { id?: string; axis?: 'x' | 'y' } = {}): HTMLElement {
  const el = document.createElement('div');
  if (attrs.id) el.setAttribute('data-stateflip-id', attrs.id);
  if (attrs.axis === 'y') {
    el.style.overflowY = 'hidden';
    Object.defineProperty(el, 'scrollHeight', { value: 200, configurable: true });
    Object.defineProperty(el, 'clientHeight', { value: 100, configurable: true });
  } else {
    el.style.overflowX = 'hidden';
    Object.defineProperty(el, 'scrollWidth', { value: 200, configurable: true });
    Object.defineProperty(el, 'clientWidth', { value: 100, configurable: true });
  }
  document.body.appendChild(el);
  return el;
}

function addClean(): HTMLElement {
  const el = document.createElement('div');
  el.style.overflowX = 'hidden';
  Object.defineProperty(el, 'scrollWidth', { value: 100, configurable: true });
  Object.defineProperty(el, 'clientWidth', { value: 100, configurable: true });
  document.body.appendChild(el);
  return el;
}

describe('clippedElements', () => {
  it('finds elements whose content overflows a clipping rule', () => {
    const x = addClipped();
    const y = addClipped({ axis: 'y' });
    addClean();
    const found = clippedElements();
    expect(found).toContain(x);
    expect(found).toContain(y);
    expect(found).toHaveLength(2);
  });

  it('skips the overlay host and anything marked ignore', () => {
    const host = document.createElement('stateflip-root');
    document.body.appendChild(host);
    const inside = addClipped();
    host.appendChild(inside);

    const ignored = addClipped();
    ignored.setAttribute('data-stateflip-ignore', '');

    expect(clippedElements()).toHaveLength(0);
  });

  it('honours the limit', () => {
    for (let i = 0; i < 5; i++) addClipped();
    expect(clippedElements(3)).toHaveLength(3);
  });
});

describe('runAxeRules', () => {
  it('scopes a rule run to an include context and returns violations', async () => {
    document.body.innerHTML = `
      <div data-stateflip-id="Scoped"><button id="inside"></button></div>
      <div><button id="outside"></button></div>
    `;
    const result = await runAxeRules(
      ['button-name'],
      [['[data-stateflip-id="Scoped"]']],
    );
    expect(result.error).toBeUndefined();
    const targets = result.violations.flatMap((v) => v.nodes.map((n) => String(n.target)));
    expect(targets.length).toBeGreaterThan(0);
    // Scoping must be exclusive: the button outside the include context is never reported.
    expect(targets.join(' ')).toContain('inside');
    expect(targets.join(' ')).not.toContain('outside');
  });

  it('reports a readable error instead of throwing when a rule id is unknown', async () => {
    document.body.innerHTML = '<p>hi</p>';
    const result = await runAxeRules(['not-a-real-rule']);
    expect(result.violations).toEqual([]);
    expect(result.error).toBeTruthy();
  });
});
