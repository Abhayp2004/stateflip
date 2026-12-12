import { act, render, renderHook, screen } from '@testing-library/react';
import { StrictMode, useContext, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { StateBoundary, StateFlipProvider, useUIState } from '../src';
import type { StateFlipStore } from '../src/core/store';
import { StoreContext } from '../src/react/context';

const users = [{ name: 'Ada' }, { name: 'Linus' }, { name: 'Grace' }];

function setup(real: { loading: boolean; error: unknown; data: unknown }, options = {}) {
  let store: StateFlipStore | null = null;
  const wrapper = ({ children }: { children: ReactNode }) => (
    <StateFlipProvider persist={false}>{children}</StateFlipProvider>
  );
  const hook = renderHook(
    () => {
      store = useContext(StoreContext);
      return useUIState('UserList', real, options);
    },
    { wrapper },
  );
  return { hook, store: () => store! };
}

describe('useUIState', () => {
  it('returns the real object untouched by default', () => {
    const real = { loading: false, error: null, data: users };
    const { hook } = setup(real);
    expect(hook.result.current).toBe(real);
  });

  it('returns real values without a provider', () => {
    const real = { loading: true, error: null, data: undefined };
    const { result } = renderHook(() => useUIState('X', real));
    expect(result.current).toBe(real);
  });

  it('forces loading', () => {
    const { hook, store } = setup({ loading: false, error: null, data: users });
    act(() => store().setOverride('UserList', 'loading'));
    expect(hook.result.current).toEqual({ loading: true, error: null, data: undefined });
  });

  it('forces empty matching the data shape', () => {
    const { hook, store } = setup({ loading: false, error: null, data: users });
    act(() => store().setOverride('UserList', 'empty'));
    expect(hook.result.current).toEqual({ loading: false, error: null, data: [] });

    const obj = setup({ loading: false, error: null, data: { name: 'Ada' } });
    act(() => obj.store().setOverride('UserList', 'empty'));
    expect(obj.hook.result.current.data).toEqual({});

    const num = setup({ loading: false, error: null, data: 42 });
    act(() => num.store().setOverride('UserList', 'empty'));
    expect(num.hook.result.current.data).toBeNull();
  });

  it('forces error with a stable default error', () => {
    const { hook, store } = setup({ loading: true, error: null, data: users });
    act(() => store().setOverride('UserList', 'error'));
    const first = hook.result.current;
    expect(first.loading).toBe(false);
    expect(first.error).toBeInstanceOf(Error);
    expect((first.error as Error).message).toContain('UserList');
    hook.rerender();
    expect(hook.result.current.error).toBe(first.error);
  });

  it('forces partial by trimming to the first item', () => {
    const { hook, store } = setup({ loading: false, error: null, data: users });
    act(() => store().setOverride('UserList', 'partial'));
    expect(hook.result.current.data).toEqual([{ name: 'Ada' }]);
  });

  it('success means real values', () => {
    const real = { loading: false, error: null, data: users };
    const { hook, store } = setup(real);
    act(() => store().setOverride('UserList', 'success'));
    expect(hook.result.current).toBe(real);
  });

  it('uses mocks', () => {
    const boom = new Error('Forced error');
    const { hook, store } = setup(
      { loading: false, error: null, data: users },
      { mocks: { partial: [{ name: 'Only' }], error: boom, empty: null } },
    );
    act(() => store().setOverride('UserList', 'partial'));
    expect(hook.result.current.data).toEqual([{ name: 'Only' }]);
    act(() => store().setOverride('UserList', 'error'));
    expect(hook.result.current.error).toBe(boom);
    act(() => store().setOverride('UserList', 'empty'));
    expect(hook.result.current.data).toBeNull();
  });

  it('ignores overrides for states the component does not support', () => {
    const real = { loading: false, error: null, data: users };
    const { hook, store } = setup(real, { states: ['loading'] });
    act(() => store().setOverride('UserList', 'error'));
    expect(hook.result.current).toBe(real);
  });

  it('registers with label and states, and unregisters on unmount', () => {
    const { hook, store } = setup(
      { loading: false, error: null, data: users },
      { label: 'User list', states: ['loading', 'error'] },
    );
    expect(store().getSnapshot().components).toEqual([
      { id: 'UserList', label: 'User list', states: ['loading', 'error'], mounted: 1 },
    ]);
    hook.unmount();
    expect(store().getSnapshot().components).toEqual([]);
  });

  it('keeps one registration per instance under StrictMode', () => {
    let store: StateFlipStore | null = null;
    function Probe() {
      store = useContext(StoreContext);
      useUIState('Strict', { loading: false, data: [] });
      return null;
    }
    render(
      <StrictMode>
        <StateFlipProvider persist={false}>
          <Probe />
          <Probe />
        </StateFlipProvider>
      </StrictMode>,
    );
    expect(store!.getSnapshot().components[0]!.mounted).toBe(2);
  });
});

describe('StateBoundary', () => {
  it('renders the fallback for the forced state', () => {
    let store: StateFlipStore | null = null;
    function Grab() {
      store = useContext(StoreContext);
      return null;
    }
    render(
      <StateFlipProvider persist={false}>
        <Grab />
        <StateBoundary id="Cart" loading={<p>Spinner</p>} empty={<p>Empty cart</p>}>
          <p>Cart items</p>
        </StateBoundary>
      </StateFlipProvider>,
    );
    expect(screen.getByText('Cart items')).toBeTruthy();
    expect(store!.getSnapshot().components[0]!.states).toEqual([
      'loading',
      'empty',
      'success',
    ]);
    act(() => store!.setOverride('Cart', 'empty'));
    expect(screen.getByText('Empty cart')).toBeTruthy();
    expect(screen.queryByText('Cart items')).toBeNull();
    act(() => store!.setOverride('Cart', null));
    expect(screen.getByText('Cart items')).toBeTruthy();
  });
});
