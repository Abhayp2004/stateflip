import { describe, expect, it, vi } from 'vitest';
import { countActive, createStore } from '../src/core/store';
import { DEFAULT_MODIFIERS } from '../src/core/types';

describe('store', () => {
  it('registers and unregisters components', () => {
    const store = createStore();
    const off = store.register('UserList', { label: 'User list' });
    expect(store.getSnapshot().components).toEqual([
      {
        id: 'UserList',
        label: 'User list',
        states: ['loading', 'empty', 'error', 'success', 'partial'],
        mounted: 1,
      },
    ]);
    off();
    expect(store.getSnapshot().components).toEqual([]);
  });

  it('counts duplicate ids and merges their supported states', () => {
    const store = createStore();
    const a = store.register('Row', { states: ['loading'] });
    const b = store.register('Row', { states: ['error'] });
    const row = store.getSnapshot().components[0]!;
    expect(row.mounted).toBe(2);
    expect(row.states).toEqual(['loading', 'error']);
    a();
    expect(store.getSnapshot().components[0]!.mounted).toBe(1);
    b();
    expect(store.getSnapshot().components).toHaveLength(0);
  });

  it('ignores a second call to the same unregister function', () => {
    const store = createStore();
    const a = store.register('X');
    store.register('X');
    a();
    a();
    expect(store.getSnapshot().components[0]!.mounted).toBe(1);
  });

  it('survives StrictMode style mount, unmount, mount', () => {
    const store = createStore();
    store.setOverride('X', 'error');
    const first = store.register('X');
    first();
    store.register('X');
    expect(store.getSnapshot().components[0]!.mounted).toBe(1);
    expect(store.getOverride('X')).toBe('error');
  });

  it('sets and clears overrides, treating success as real', () => {
    const store = createStore();
    store.setOverride('A', 'loading');
    expect(store.getOverride('A')).toBe('loading');
    store.setOverride('A', 'success');
    expect(store.getOverride('A')).toBeNull();
    store.setOverride('A', 'empty');
    store.setOverride('A', null);
    expect(store.getSnapshot().overrides).toEqual({});
  });

  it('notifies listeners only on real changes and keeps snapshots stable', () => {
    const store = createStore();
    const listener = vi.fn();
    store.subscribe(listener);
    const before = store.getSnapshot();
    store.setOverride('A', null);
    store.setModifier('rtl', false);
    expect(listener).not.toHaveBeenCalled();
    expect(store.getSnapshot()).toBe(before);
    store.setModifier('rtl', true);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('tracks modifiers, counts active overrides and resets', () => {
    const store = createStore();
    expect(store.getSnapshot().modifiers).toEqual(DEFAULT_MODIFIERS);
    store.setModifier('rtl', true);
    store.setModifier('fontScale', 1.5);
    store.setModifier('network', 'slow');
    store.setOverride('A', 'error');
    expect(countActive(store.getSnapshot())).toBe(4);
    store.resetAll();
    expect(store.getSnapshot().modifiers).toEqual(DEFAULT_MODIFIERS);
    expect(countActive(store.getSnapshot())).toBe(0);
  });

  it('hydrates persisted state', () => {
    const store = createStore();
    store.hydrate({
      overrides: { A: 'partial' },
      modifiers: { ...DEFAULT_MODIFIERS, longText: true },
    });
    expect(store.getOverride('A')).toBe('partial');
    expect(store.getSnapshot().modifiers.longText).toBe(true);
  });

  it('keeps notifying later listeners when an earlier one throws', () => {
    // The thrown error is re-queued with setTimeout; fake timers hold it so it does
    // not surface as an unhandled error after the test finishes.
    vi.useFakeTimers();
    try {
      const store = createStore();
      const bad = vi.fn(() => {
        throw new Error('bad subscriber');
      });
      const good = vi.fn();
      store.subscribe(bad);
      store.subscribe(good);

      expect(() => store.setModifier('rtl', true)).not.toThrow();
      expect(bad).toHaveBeenCalledTimes(1);
      expect(good).toHaveBeenCalledTimes(1);
      // The store still applied the change despite the throw.
      expect(store.getSnapshot().modifiers.rtl).toBe(true);
    } finally {
      vi.clearAllTimers();
      vi.useRealTimers();
    }
  });
});
