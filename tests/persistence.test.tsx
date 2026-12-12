import { act, render } from '@testing-library/react';
import { useContext } from 'react';
import { describe, expect, it } from 'vitest';
import { StateFlipProvider } from '../src';
import {
  buildShareUrl,
  decodeState,
  encodeState,
  loadFromStorage,
  loadInitialState,
  saveToStorage,
  STORAGE_KEY,
  URL_PARAM,
} from '../src/core/persistence';
import type { StateFlipStore } from '../src/core/store';
import { DEFAULT_MODIFIERS, type PersistedState } from '../src/core/types';
import { StoreContext } from '../src/react/context';

const sample: PersistedState = {
  overrides: {
    UserList: 'loading',
    'Cart ünïcode': 'error',
    Profile: 'partial',
    X: 'empty',
  },
  modifiers: {
    ...DEFAULT_MODIFIERS,
    rtl: true,
    longText: true,
    fontScale: 1.25,
    network: 'slow',
  },
};

describe('persistence', () => {
  it('round-trips through localStorage', () => {
    saveToStorage(sample);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).v).toBe(1);
    expect(loadFromStorage()).toEqual(sample);
  });

  it('removes the storage key when nothing is forced', () => {
    saveToStorage(sample);
    saveToStorage({ overrides: {}, modifiers: { ...DEFAULT_MODIFIERS } });
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('ignores corrupt or unknown storage values', () => {
    localStorage.setItem(STORAGE_KEY, '{nope');
    expect(loadFromStorage()).toBeNull();
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        v: 1,
        overrides: { A: 'bogus', B: 'error' },
        modifiers: { fontScale: 9 },
      }),
    );
    expect(loadFromStorage()).toEqual({
      overrides: { B: 'error' },
      modifiers: DEFAULT_MODIFIERS,
    });
  });

  it('encodes compact base64url and decodes it back', () => {
    const encoded = encodeState(sample);
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeState(encoded)).toEqual(sample);
    expect(decodeState('%%%')).toBeNull();
  });

  it('builds a share link that keeps other params', () => {
    const url = new URL(buildShareUrl('http://localhost/team?tab=2#top', sample));
    expect(url.searchParams.get('tab')).toBe('2');
    expect(url.hash).toBe('#top');
    expect(decodeState(url.searchParams.get(URL_PARAM)!)).toEqual(sample);
  });

  it('prefers the URL param over localStorage', () => {
    saveToStorage({ overrides: { A: 'error' }, modifiers: { ...DEFAULT_MODIFIERS } });
    const fromUrl = {
      overrides: { B: 'loading' as const },
      modifiers: { ...DEFAULT_MODIFIERS },
    };
    const href = buildShareUrl('http://localhost/', fromUrl);
    expect(loadInitialState(href)).toEqual(fromUrl);
    expect(loadInitialState('http://localhost/')?.overrides).toEqual({ A: 'error' });
  });

  it('hydrates the provider from the URL and keeps the URL in sync', () => {
    const href = buildShareUrl(window.location.href, {
      overrides: { Cart: 'empty' },
      modifiers: { ...DEFAULT_MODIFIERS },
    });
    window.history.replaceState(null, '', href);
    let store: StateFlipStore | null = null;
    function Grab() {
      store = useContext(StoreContext);
      return null;
    }
    render(
      <StateFlipProvider>
        <Grab />
      </StateFlipProvider>,
    );
    expect(store!.getOverride('Cart')).toBe('empty');
    act(() => store!.resetAll());
    expect(window.location.search).not.toContain(URL_PARAM);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});
