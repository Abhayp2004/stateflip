import { act, render, renderHook, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useContext, useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StateFlipProvider, useUIState } from '../src';
import { stressData } from '../src/core/dataStress';
import { decodeState, encodeState } from '../src/core/persistence';
import type { StateFlipStore } from '../src/core/store';
import { DEFAULT_MODIFIERS } from '../src/core/types';
import { createSkeletonModifier, getSkeletonTimings } from '../src/modifiers/device';
import { createLayoutModifier } from '../src/modifiers/layout';
import { germanExpand } from '../src/modifiers/longText';
import { createNetworkModifier, urlMatches } from '../src/modifiers/network';
import { createLocaleModifier } from '../src/modifiers/locale';
import { rewriteWidthQuery } from '../src/modifiers/mediaWidth';
import { createPreferencesModifier } from '../src/modifiers/preferences';
import { StoreContext } from '../src/react/context';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const NO_PREFS = {
  darkMode: false,
  highContrast: false,
  reducedMotion: false,
  forcedColors: false,
};

describe('url patterns', () => {
  it('matches substrings and stars', () => {
    expect(urlMatches('/api/users', 'http://localhost/api/users?x=1')).toBe(true);
    expect(urlMatches('/api/users', 'http://localhost/api/stats')).toBe(false);
    expect(urlMatches('*/stats', 'http://localhost/api/stats')).toBe(true);
    expect(urlMatches('*', 'http://localhost/anything')).toBe(true);
    expect(urlMatches('', 'http://localhost/anything')).toBe(false);
    expect(urlMatches('   ', 'http://localhost/anything')).toBe(false);
  });
});

describe('network rules', () => {
  let realFetch: typeof fetch;
  beforeEach(() => {
    realFetch = vi.fn(async () => new Response('ok')) as unknown as typeof fetch;
    window.fetch = realFetch;
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('applies delay, 500, empty, malformed, and timeout on fetch', async () => {
    const net = createNetworkModifier({ slowDelay: 25 });
    net.apply({
      mode: 'normal',
      rules: [
        { id: 'a', pattern: '/delay', action: 'delay', ms: 20 },
        { id: 'b', pattern: '/boom', action: '500' },
        { id: 'c', pattern: '/empty', action: 'empty' },
        { id: 'd', pattern: '/bad', action: 'malformed' },
        { id: 'e', pattern: '/hang', action: 'timeout', ms: 15 },
      ],
    });

    const delayed = window.fetch('/delay');
    await vi.waitFor(async () => {
      expect(await (await delayed).text()).toBe('ok');
    });

    expect((await window.fetch('/boom')).status).toBe(500);
    expect(await (await window.fetch('/empty')).text()).toBe('');
    expect(await (await window.fetch('/bad')).text()).toBe('{');
    await expect(window.fetch('/hang')).rejects.toMatchObject({ name: 'TimeoutError' });
    expect(realFetch).toHaveBeenCalledTimes(1);

    await window.fetch('/other');
    expect(realFetch).toHaveBeenCalledTimes(2);
    net.cleanup();
    expect(window.fetch).toBe(realFetch);
  });

  it('fakes XHR status and body, and leaves other URLs on the real XHR', async () => {
    const net = createNetworkModifier();
    const before = window.XMLHttpRequest;
    net.apply({
      mode: 'normal',
      rules: [
        { id: 'b', pattern: '/boom', action: '500' },
        { id: 'c', pattern: '/empty', action: 'empty' },
      ],
    });

    const failed = await xhrResult('/boom');
    expect(failed.status).toBe(500);
    expect(failed.body).toContain('Forced network failure');

    const empty = await xhrResult('/empty');
    expect(empty.status).toBe(200);
    expect(empty.body).toBe('');

    expect(window.XMLHttpRequest).not.toBe(before);
    net.cleanup();
    expect(window.XMLHttpRequest).toBe(before);
  });

  it('forwards XHR request options and parses forced JSON bodies', async () => {
    const net = createNetworkModifier();
    net.apply({ mode: 'normal', rules: [{ id: 'b', pattern: '/boom', action: '500' }] });
    const xhr = new XMLHttpRequest();
    xhr.open('GET', '/boom');
    xhr.responseType = 'json';
    xhr.timeout = 1234;
    xhr.withCredentials = true;
    expect(xhr.responseType).toBe('json');
    expect(xhr.timeout).toBe(1234);
    expect(xhr.withCredentials).toBe(true);
    const response = await new Promise<unknown>((resolve) => {
      xhr.onload = () => resolve(xhr.response);
      xhr.send();
    });
    expect(response).toMatchObject({ error: expect.any(String) });
    net.cleanup();
  });
});

function xhrResult(url: string): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', url);
    xhr.addEventListener('load', () =>
      resolve({ status: xhr.status, body: xhr.responseText }),
    );
    xhr.addEventListener('error', () => reject(new Error('xhr error')));
    xhr.send();
  });
}

describe('data stress', () => {
  const users = [{ name: 'Ada' }, { name: 'Grace' }];

  it('rewrites shapes', () => {
    expect(stressData(users, 'zero')).toEqual([]);
    expect(stressData(users, 'one')).toEqual([{ name: 'Ada' }]);
    expect(stressData(users, 'thousand')).toHaveLength(1000);
    expect(stressData({ name: 'Ada' }, 'thousand')).toEqual({ name: 'Ada' });
    expect(stressData(users, 'nulls')).toEqual([{ name: null }, { name: null }]);
    expect(JSON.stringify(stressData(users, 'emoji'))).toContain('😀');
    expect(JSON.stringify(stressData(users, 'longWords'))).toContain(
      'Supercalifragilisticexpialidocious',
    );
  });

  it('stresses product copy without breaking keys or image paths', () => {
    const products = Array.from({ length: 7 }, (_, id) => ({
      id,
      slug: `product-${id}`,
      image: `product-${id}-photo`,
      name: `Product ${id}`,
    }));
    let store: StateFlipStore | null = null;
    function Grid() {
      store = useContext(StoreContext);
      const { data } = useUIState('Products', { data: products });
      return (
        <ul>
          {data.map((product) => (
            <li key={product.slug}>
              <a href={`/products/${product.slug}`}>{product.name}</a>
              <img
                alt=""
                src={
                  product.image.startsWith('/')
                    ? product.image
                    : `/images/${product.image}.webp`
                }
              />
            </li>
          ))}
        </ul>
      );
    }
    const { container } = render(
      <StateFlipProvider persist={false} overlay={false}>
        <Grid />
      </StateFlipProvider>,
    );
    const grid = within(container);
    const cards = grid.getAllByRole('listitem');
    const images = [...container.querySelectorAll('img')].map((img) => img.src);

    act(() => store!.setModifier('dataStress', 'longWords'));
    expect(grid.getAllByRole('listitem')).toEqual(cards);
    expect(grid.getAllByRole('link')[0]?.textContent).toContain(
      'Supercalifragilisticexpialidocious',
    );
    expect([...container.querySelectorAll('img')].map((img) => img.src)).toEqual(images);

    act(() => store!.setModifier('dataStress', 'nulls'));
    expect(grid.getAllByRole('listitem')).toEqual(cards);
    expect(grid.getAllByRole('link')[0]?.textContent).toBe('');
    expect([...container.querySelectorAll('img')].map((img) => img.src)).toEqual(images);

    act(() => store!.setModifier('dataStress', 'off'));
    expect(grid.getAllByRole('listitem')).toEqual(cards);
    expect(grid.getByRole('link', { name: 'Product 0' }).getAttribute('href')).toBe(
      '/products/product-0',
    );
  });

  it('useUIState applies stress unless a component state is forced', () => {
    let store: StateFlipStore | null = null;
    const real = { loading: false, error: null, data: users };
    const wrapper = ({ children }: { children: ReactNode }) => (
      <StateFlipProvider persist={false}>{children}</StateFlipProvider>
    );
    const hook = renderHook(
      () => {
        store = useContext(StoreContext);
        return useUIState('UserList', real);
      },
      { wrapper },
    );
    act(() => store!.setModifier('dataStress', 'one'));
    expect(hook.result.current.data).toEqual([{ name: 'Ada' }]);
    act(() => store!.setOverride('UserList', 'loading'));
    expect(hook.result.current).toMatchObject({ loading: true, data: undefined });
    act(() => store!.setOverride('UserList', null));
    expect(hook.result.current.data).toEqual([{ name: 'Ada' }]);
  });
});

describe('layout, preferences, locale text, skeletons', () => {
  it('sets viewport and zoom, then restores them', () => {
    const layout = createLayoutModifier();
    layout.apply({ viewport: 'mobile', zoom: 2, highlightOverflow: false });
    const html = document.documentElement;
    expect(html.dataset.stateflipViewport).toBe('mobile');
    expect(html.dataset.stateflipZoom).toBe('2');
    expect(html.style.getPropertyValue('--stateflip-zoom')).toBe('2');
    expect(document.getElementById('stateflip-layout')?.textContent).toContain(
      ':not(stateflip-root)',
    );
    layout.cleanup();
    expect(html.dataset.stateflipViewport).toBeUndefined();
    expect(html.dataset.stateflipZoom).toBeUndefined();
    expect(html.style.getPropertyValue('--stateflip-zoom')).toBe('');
  });

  it('notifies media query listeners when a preference flips', () => {
    const prefs = createPreferencesModifier();
    prefs.apply({ ...NO_PREFS, reducedMotion: true });
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    expect(mql.matches).toBe(false);
    const seen: boolean[] = [];
    mql.addEventListener('change', (e) => seen.push((e as MediaQueryListEvent).matches));
    prefs.apply({ ...NO_PREFS, darkMode: true });
    expect(mql.matches).toBe(true);
    expect(seen).toEqual([true]);
    prefs.cleanup();
  });

  it('forces locale for Intl, toLocale* and navigator, then restores', () => {
    const before = navigator.language;
    const locale = createLocaleModifier();
    locale.apply('de-DE');
    expect((1234.5).toLocaleString()).toBe('1.234,5');
    expect(new Intl.NumberFormat().format(1234.5)).toBe('1.234,5');
    expect((1234.5).toLocaleString('en-US')).toBe('1,234.5');
    expect(navigator.language).toBe('de-DE');
    expect(document.documentElement.lang).toBe('de-DE');
    locale.cleanup();
    expect(navigator.language).toBe(before);
    expect(Object.prototype.hasOwnProperty.call(navigator, 'language')).toBe(false);
  });

  it('remounts the app when the locale changes', () => {
    let store: StateFlipStore | null = null;
    let mounts = 0;
    function Probe() {
      store = useContext(StoreContext);
      useEffect(() => {
        mounts++;
      }, []);
      return null;
    }
    render(
      <StateFlipProvider persist={false}>
        <Probe />
      </StateFlipProvider>,
    );
    expect(mounts).toBe(1);
    act(() => store!.setModifier('locale', 'ja-JP'));
    expect(mounts).toBe(2);
    act(() => store!.setModifier('locale', 'off'));
  });

  it('preserves the host matchMedia through inactive cleanup and preference toggles', () => {
    const matchMedia = vi.fn((media: string) => ({ matches: false, media }));
    vi.stubGlobal('matchMedia', matchMedia);
    const prefs = createPreferencesModifier();
    try {
      prefs.cleanup();
      expect(window.matchMedia).toBe(matchMedia);
      prefs.apply({
        darkMode: true,
        highContrast: true,
        reducedMotion: true,
        forcedColors: true,
      });
      const query = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = vi.fn();
      query.addEventListener('change', onChange);
      expect(query.matches).toBe(true);
      expect(window.matchMedia('(prefers-contrast: more)').matches).toBe(true);
      expect(window.matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
      expect(window.matchMedia('(forced-colors: active)').matches).toBe(true);
      expect(document.documentElement.dataset.stateflipScheme).toBe('dark');
      prefs.cleanup();
      prefs.cleanup();
      expect(document.documentElement.dataset.stateflipScheme).toBeUndefined();
      expect(window.matchMedia).toBe(matchMedia);
      expect(query.matches).toBe(false);
      expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ matches: false }));
    } finally {
      prefs.cleanup();
      vi.unstubAllGlobals();
    }
  });

  it('expands German-length text about 30%', () => {
    expect(germanExpand('Save').length).toBeGreaterThanOrEqual(
      Math.ceil('Save'.length * 1.3),
    );
    expect(germanExpand('Save')).not.toContain('~');
  });

  it('records skeleton time when aria-busy clears', async () => {
    document.body.innerHTML = '<div aria-busy="true" data-stateflip-id="Stats">…</div>';
    const skeletons = createSkeletonModifier();
    skeletons.apply();
    document.querySelector('[data-stateflip-id="Stats"]')!.removeAttribute('aria-busy');
    await flush();
    expect(getSkeletonTimings()[0]?.label).toBe('Stats');
    expect(getSkeletonTimings()[0]?.ms).toBeGreaterThanOrEqual(0);
    skeletons.cleanup();
    expect(getSkeletonTimings()).toEqual([]);
  });

  it('times nested skeletons once, at the outer region', async () => {
    document.body.innerHTML =
      '<ul aria-busy="true" data-stateflip-id="Users"><li class="skeleton"></li><li class="skeleton"></li></ul>';
    const skeletons = createSkeletonModifier();
    skeletons.apply();
    document.body.innerHTML = '';
    await flush();
    expect(getSkeletonTimings().map((s) => s.label)).toEqual(['Users']);
    skeletons.cleanup();
  });
});

describe('viewport presets drive width media queries', () => {
  const ON = '(min-width: 0px)';
  const OFF = '(min-width: 99999px)';

  it('answers width features for the emulated width and keeps the rest', () => {
    const at390 = (query: string) => rewriteWidthQuery(query, 390);
    expect(at390('(max-width: 760px)')).toBe(ON);
    expect(at390('(min-width:48rem)')).toBe(OFF);
    expect(at390('(width >= 600px)')).toBe(OFF);
    expect(at390('(320px <= width < 600px)')).toBe(ON);
    expect(at390('screen and (max-width: 20em), print')).toBe(`screen and ${OFF}, print`);
    expect(at390('(prefers-color-scheme: dark)')).toBe('(prefers-color-scheme: dark)');
    expect(at390('(max-width: calc(1px + 1em))')).toBe('(max-width: calc(1px + 1em))');
  });

  it('switches stylesheet breakpoints, including later sheets, then restores them', async () => {
    const add = () => {
      const style = document.createElement('style');
      style.textContent = '@media (max-width: 760px) { p { color: red } }';
      document.head.appendChild(style);
      return style;
    };
    const media = (style: HTMLStyleElement) =>
      (style.sheet!.cssRules[0] as CSSMediaRule).media.mediaText;
    const first = add();
    const before = media(first);
    const layout = createLayoutModifier();
    layout.apply({ viewport: 'mobile', zoom: 1, highlightOverflow: false });
    expect(media(first)).toBe(ON);
    const later = add();
    await flush();
    expect(media(later)).toBe(ON);
    layout.apply({ viewport: 'tablet', zoom: 1, highlightOverflow: false });
    expect(media(first)).toBe(OFF);
    layout.apply({ viewport: 'full', zoom: 2, highlightOverflow: false });
    expect(media(first)).toBe(before);
    layout.apply({ viewport: 'mobile', zoom: 1, highlightOverflow: false });
    layout.cleanup();
    expect(media(first)).toBe(before);
    expect(media(later)).toBe(before);
    first.remove();
    later.remove();
  });

  it('answers matchMedia width queries for the emulated width', () => {
    vi.stubGlobal('matchMedia', (media: string) => ({ media, matches: media === ON }));
    const prefs = createPreferencesModifier();
    try {
      prefs.apply({ ...NO_PREFS, width: 390 });
      const query = window.matchMedia('(max-width: 600px)');
      const seen = vi.fn();
      query.addEventListener('change', seen);
      expect(query.matches).toBe(true);
      prefs.apply({ ...NO_PREFS, width: 768 });
      expect(query.matches).toBe(false);
      expect(seen).toHaveBeenCalledTimes(1);
    } finally {
      prefs.cleanup();
      vi.unstubAllGlobals();
    }
  });
});

describe('forced colors', () => {
  it('blackens painted surfaces, leaves transparent layers alone, and cleans up', async () => {
    const style = document.createElement('style');
    style.textContent =
      '.card{background:#fff}.fade{background-image:linear-gradient(#fff,#eee)}';
    document.head.appendChild(style);
    document.body.innerHTML =
      '<div id="card" class="card"><h2>Title</h2></div><div id="layer"></div><div id="fade" class="fade"></div>' +
      '<div data-stateflip-ignore><i id="own" class="card"></i></div>';
    const html = document.body.innerHTML;
    const bg = (id: string) =>
      getComputedStyle(document.getElementById(id)!).backgroundColor;
    const clear = bg('layer');
    const prefs = createPreferencesModifier();
    prefs.apply({ ...NO_PREFS, forcedColors: true });
    expect(bg('card')).toBe('rgb(0, 0, 0)');
    expect(bg('fade')).toBe('rgb(0, 0, 0)');
    expect(bg('layer')).toBe(clear);
    expect(bg('own')).toBe('rgb(255, 255, 255)');

    document.getElementById('layer')!.className = 'card';
    document.body.insertAdjacentHTML('beforeend', '<p id="new" class="card">x</p>');
    await flush();
    expect(bg('layer')).toBe('rgb(0, 0, 0)');
    expect(bg('new')).toBe('rgb(0, 0, 0)');

    document.getElementById('new')!.remove();
    document.getElementById('layer')!.removeAttribute('class');
    prefs.cleanup();
    expect(document.body.innerHTML).toBe(html);
    style.remove();
  });
});

describe('share links include v0.2 modifiers', () => {
  it('round-trips rules, stress, zoom, and locale', () => {
    const state = {
      overrides: { UserList: 'empty' as const },
      modifiers: {
        ...DEFAULT_MODIFIERS,
        dataStress: 'emoji' as const,
        zoom: 2 as const,
        locale: 'de-DE' as const,
        germanText: true,
        viewport: 'mobile' as const,
        networkRules: [
          { id: 'r1', pattern: '/api/*', action: 'malformed' as const, ms: 50 },
        ],
      },
    };
    expect(decodeState(encodeState(state))).toEqual(state);
  });
});
