import { render, renderHook, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StateBoundary, StateFlipProvider, useUIState } from '../src';
import * as noop from '../src/noop';
import { saveToStorage } from '../src/core/persistence';
import { DEFAULT_MODIFIERS } from '../src/core/types';
import { HOST_TAG } from '../src/overlay/Overlay';

function forceEverything() {
  saveToStorage({
    overrides: { UserList: 'error', Cart: 'empty' },
    modifiers: { ...DEFAULT_MODIFIERS, rtl: true, network: 'fail' },
  });
}

function expectPassThrough(wrapper: (props: { children: ReactNode }) => ReactNode) {
  forceEverything();
  const addListener = vi.spyOn(window, 'addEventListener');
  const realFetch = window.fetch;
  const real = { loading: false, error: null, data: [1, 2] };

  const { result } = renderHook(() => useUIState('UserList', real), { wrapper });
  expect(result.current).toBe(real);

  render(
    <>
      {wrapper({
        children: (
          <StateBoundary id="Cart" empty={<p>Empty</p>}>
            <p>Items</p>
          </StateBoundary>
        ),
      })}
    </>,
  );
  expect(screen.getByText('Items')).toBeTruthy();
  expect(document.querySelector(HOST_TAG)).toBeNull();
  expect(document.querySelector('stateflip-boundary')).toBeNull();
  expect(document.documentElement.hasAttribute('dir')).toBe(false);
  expect(window.fetch).toBe(realFetch);
  expect(addListener.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(0);
}

describe('production safety', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('is a pass-through when NODE_ENV is production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expectPassThrough(({ children }) => (
      <StateFlipProvider>{children}</StateFlipProvider>
    ));
  });

  it('is a pass-through with enabled={false}', () => {
    expectPassThrough(({ children }) => (
      <StateFlipProvider enabled={false}>{children}</StateFlipProvider>
    ));
  });

  it('noop entry has the same API and does nothing', () => {
    expectPassThrough(({ children }) => (
      <noop.StateFlipProvider>{children}</noop.StateFlipProvider>
    ));
    const real = { loading: true };
    const { result } = renderHook(() => noop.useUIState('X', real, { label: 'X' }));
    expect(result.current).toBe(real);
    render(
      <noop.StateBoundary id="Y" loading={<p>L</p>}>
        <p>Child</p>
      </noop.StateBoundary>,
    );
    expect(screen.getByText('Child')).toBeTruthy();
  });

  it('exports the same names from both entries', async () => {
    const main = await import('../src');
    expect(Object.keys(noop).sort()).toEqual(Object.keys(main).sort());
  });
});
