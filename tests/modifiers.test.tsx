import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StateFlipProvider } from '../src';
import { createStore } from '../src/core/store';
import { startModifiers } from '../src/modifiers/controller';
import { createFontScaleModifier } from '../src/modifiers/fontScale';
import { createLongTextModifier, pseudoLocalize } from '../src/modifiers/longText';
import { createNetworkModifier } from '../src/modifiers/network';
import { createRtlModifier } from '../src/modifiers/rtl';
import { HOST_TAG } from '../src/overlay/Overlay';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('rtl', () => {
  it('sets dir=rtl and removes it when there was none', () => {
    const rtl = createRtlModifier();
    rtl.apply();
    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
    rtl.cleanup();
    expect(document.documentElement.hasAttribute('dir')).toBe(false);
  });

  it('restores an existing dir value', () => {
    document.documentElement.setAttribute('dir', 'ltr');
    const rtl = createRtlModifier();
    rtl.apply();
    rtl.apply();
    rtl.cleanup();
    rtl.cleanup();
    expect(document.documentElement.getAttribute('dir')).toBe('ltr');
  });
});

describe('font scale', () => {
  it('sets a root percentage and restores the original inline value', () => {
    document.documentElement.style.fontSize = '18px';
    const fs = createFontScaleModifier();
    fs.apply(1.5);
    expect(document.documentElement.style.fontSize).toMatch(/%$/);
    fs.apply(1.25);
    fs.cleanup();
    expect(document.documentElement.style.fontSize).toBe('18px');
  });

  it('uses 125% / 150% when the app sets no root size', () => {
    const fs = createFontScaleModifier();
    fs.apply(1.25);
    expect(document.documentElement.style.fontSize).toBe('125%');
    fs.apply(1.5);
    expect(document.documentElement.style.fontSize).toBe('150%');
    fs.cleanup();
    expect(document.documentElement.style.fontSize).toBe('');
  });
});

describe('long text', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('pseudo-localizes about 40% longer and keeps surrounding whitespace', () => {
    expect(pseudoLocalize('Save')).toBe('Saavee~~');
    const long = 'Monthly active collaborators';
    expect(pseudoLocalize(long).length).toBeGreaterThanOrEqual(
      Math.ceil(long.length * 1.4),
    );
    expect(pseudoLocalize('  Hi ')).toBe('  Hii~~ ');
    expect(pseudoLocalize('   ')).toBe('   ');
  });

  it('pads text, skips inputs/scripts/overlay, and restores exactly', async () => {
    document.body.innerHTML = `
      <h1>Team dashboard</h1>
      <p>Hello <b>world</b> </p>
      <textarea>Typed text</textarea>
      <script>var x = "code";</script>
      <style>.a{}</style>
      <div data-stateflip-ignore>Ignored</div>
      <stateflip-root>Overlay</stateflip-root>`;
    const before = document.body.innerHTML;
    const lt = createLongTextModifier();
    lt.apply();
    expect(document.querySelector('h1')!.textContent).toBe(
      pseudoLocalize('Team dashboard'),
    );
    expect(document.querySelector('b')!.textContent).toBe(pseudoLocalize('world'));
    expect(document.querySelector('textarea')!.value).toBe('Typed text');
    expect(document.querySelector('script')!.textContent).toBe('var x = "code";');
    expect(document.querySelector('[data-stateflip-ignore]')!.textContent).toBe(
      'Ignored',
    );
    expect(document.querySelector('stateflip-root')!.textContent).toBe('Overlay');
    lt.cleanup();
    expect(document.body.innerHTML).toBe(before);
  });

  it('pads text added or changed later, and keeps app updates on cleanup', async () => {
    document.body.innerHTML = '<p id="a">One</p>';
    const lt = createLongTextModifier();
    lt.apply();
    const p = document.getElementById('a')!;
    const span = document.createElement('span');
    span.textContent = 'Added';
    document.body.appendChild(span);
    await flush();
    expect(span.textContent).toBe(pseudoLocalize('Added'));

    (p.firstChild as Text).data = 'Two';
    await flush();
    expect(p.textContent).toBe(pseudoLocalize('Two'));

    lt.cleanup();
    expect(p.textContent).toBe('Two');
    expect(span.textContent).toBe('Added');
  });

  it('works with React re-renders', async () => {
    function Counter() {
      const [n, setN] = useState(0);
      return <button onClick={() => setN(n + 1)}>Clicked {n} times</button>;
    }
    const { container } = render(<Counter />);
    const lt = createLongTextModifier();
    lt.apply();
    const button = container.querySelector('button')!;
    expect(button.textContent).not.toBe('Clicked 0 times');
    act(() => button.click());
    await act(flush);
    expect(button.textContent).toContain('~');
    lt.cleanup();
    expect(button.textContent).toBe('Clicked 1 times');
  });
});

describe('network', () => {
  let realFetch: typeof fetch;
  beforeEach(() => {
    realFetch = vi.fn(async () => new Response('ok')) as unknown as typeof fetch;
    window.fetch = realFetch;
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('delays requests in slow mode and restores the original fetch', async () => {
    vi.useFakeTimers();
    const net = createNetworkModifier({ slowDelay: 1000 });
    net.apply('slow');
    expect(window.fetch).not.toBe(realFetch);
    let done = false;
    const pending = window.fetch('/api').then(() => (done = true));
    await vi.advanceTimersByTimeAsync(999);
    expect(done).toBe(false);
    expect(realFetch).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await pending;
    expect(realFetch).toHaveBeenCalledWith('/api', undefined);
    net.cleanup();
    expect(window.fetch).toBe(realFetch);
  });

  it('aborts a delayed request', async () => {
    const net = createNetworkModifier({ slowDelay: 10_000 });
    net.apply('slow');
    const controller = new AbortController();
    const pending = window.fetch('/api', { signal: controller.signal });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    net.cleanup();
  });

  it('rejects in fail mode by default', async () => {
    const net = createNetworkModifier();
    net.apply('fail');
    await expect(window.fetch('/api')).rejects.toBeInstanceOf(TypeError);
    expect(realFetch).not.toHaveBeenCalled();
    net.cleanup();
    expect(window.fetch).toBe(realFetch);
  });

  it('returns a 500 Response when configured', async () => {
    const net = createNetworkModifier({ failMode: '500' });
    net.apply('fail');
    const res = await window.fetch('/api');
    expect(res.status).toBe(500);
    net.cleanup();
  });

  it('switches modes without stacking wrappers', async () => {
    const net = createNetworkModifier({ slowDelay: 0 });
    net.apply('slow');
    const wrapped = window.fetch;
    net.apply('fail');
    expect(window.fetch).toBe(wrapped);
    await expect(window.fetch('/x')).rejects.toBeInstanceOf(TypeError);
    net.cleanup();
    expect(window.fetch).toBe(realFetch);
  });
});

describe('controller', () => {
  it('applies modifier changes from the store and cleans everything up', () => {
    const realFetch = window.fetch;
    const store = createStore();
    const stop = startModifiers(store);
    store.setModifier('rtl', true);
    store.setModifier('fontScale', 1.25);
    store.setModifier('network', 'fail');
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.style.fontSize).toBe('125%');
    expect(window.fetch).not.toBe(realFetch);
    store.setModifier('fontScale', 1);
    expect(document.documentElement.style.fontSize).toBe('');
    stop();
    expect(document.documentElement.hasAttribute('dir')).toBe(false);
    expect(window.fetch).toBe(realFetch);
  });

  it('every global toggle in the overlay works and Reset all restores the page', async () => {
    const realFetch = window.fetch;
    document.body.innerHTML = '';
    render(
      <StateFlipProvider persist={false}>
        <h1>Team dashboard</h1>
      </StateFlipProvider>,
    );
    fireEvent.keyDown(document.body, {
      key: 'U',
      code: 'KeyU',
      ctrlKey: true,
      shiftKey: true,
    });
    const ui = within(
      document.querySelector(HOST_TAG)!.shadowRoot as unknown as HTMLElement,
    );

    fireEvent.click(ui.getByRole('switch', { name: /Right-to-left/ }));
    fireEvent.click(ui.getByRole('switch', { name: /Long text/ }));
    fireEvent.click(
      within(ui.getByRole('radiogroup', { name: 'Font scale' })).getByLabelText('150%'),
    );
    fireEvent.click(
      within(ui.getByRole('radiogroup', { name: /Network/ })).getByLabelText('Slow'),
    );

    expect(document.documentElement.dir).toBe('rtl');
    expect(screen.getByRole('heading').textContent).toBe(
      pseudoLocalize('Team dashboard'),
    );
    expect(document.documentElement.style.fontSize).toBe('150%');
    expect(window.fetch).not.toBe(realFetch);
    expect(ui.getByLabelText('4 active overrides')).toBeTruthy();

    fireEvent.click(ui.getByRole('button', { name: 'Reset all' }));
    expect(document.documentElement.hasAttribute('dir')).toBe(false);
    expect(screen.getByRole('heading').textContent).toBe('Team dashboard');
    expect(document.documentElement.style.fontSize).toBe('');
    expect(window.fetch).toBe(realFetch);
  });
});
