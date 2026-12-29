import { act, render } from '@testing-library/react';
import { useContext } from 'react';
import { describe, expect, it } from 'vitest';
import { StateFlipProvider } from '../src';
import {
  buildShareUrl,
  decodeState,
  encodeState,
  isLocalOrigin,
  loadFromStorage,
  loadInitialState,
  readUrlState,
  saveToStorage,
  shareTarget,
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

describe('isLocalOrigin', () => {
  it('accepts local dev hosts', () => {
    for (const host of [
      'localhost',
      'LOCALHOST',
      '127.0.0.1',
      '0.0.0.0',
      '::1',
      '[::1]',
      'my-machine.local',
      'foo.localhost',
    ]) {
      expect(isLocalOrigin(host)).toBe(true);
    }
  });

  it('rejects real hosts and private LAN addresses', () => {
    for (const host of [
      'app.example.com',
      'stateflip.dev',
      '192.168.1.5',
      '10.0.0.1',
      '172.16.0.1',
      '172.31.255.255',
    ]) {
      expect(isLocalOrigin(host)).toBe(false);
    }
  });
});

describe('shareTarget', () => {
  it('returns a portable path, preserving query and hash, for a localhost href', () => {
    const target = shareTarget('http://localhost:3000/team?tab=2#top', sample);
    expect(target.relative).toBe(true);
    expect(target.value.startsWith('/')).toBe(true);
    expect(target.value).not.toMatch(/^https?:/);
    const url = new URL(target.value, 'http://localhost:3000');
    expect(url.pathname).toBe('/team');
    expect(url.searchParams.get('tab')).toBe('2');
    expect(url.hash).toBe('#top');
  });

  it('returns the absolute URL for a non-local origin', () => {
    const target = shareTarget('https://app.example.com/people', sample);
    expect(target.relative).toBe(false);
    expect(target.value).toMatch(/^https:\/\/app\.example\.com\/people/);
    expect(target.value).toBe(buildShareUrl('https://app.example.com/people', sample));
  });

  it('round-trips: a relative target resolved against any origin recovers the same state', () => {
    const target = shareTarget('http://localhost:3000/team?tab=2#top', sample);
    const resolved = new URL(target.value, 'http://some-other-host:5173').href;
    expect(readUrlState(resolved)).toEqual(sample);
  });

  it('falls back to the absolute form instead of throwing on a malformed href', () => {
    expect(() => shareTarget('not a url', sample)).not.toThrow();
    const target = shareTarget('not a url', sample);
    expect(target.relative).toBe(false);
    expect(target.value).toBe('not a url');
  });
});
