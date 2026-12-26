import type { Modifier } from './types';

export interface PreferenceState {
  darkMode: boolean;
  highContrast: boolean;
  reducedMotion: boolean;
  forcedColors: boolean;
}

const STYLE_ID = 'stateflip-preferences';

const CSS = `
html[data-stateflip-scheme="dark"]{color-scheme:dark}
html[data-stateflip-motion="reduce"] *,
html[data-stateflip-motion="reduce"] *::before,
html[data-stateflip-motion="reduce"] *::after{
  animation-duration:.01ms !important;
  animation-iteration-count:1 !important;
  transition-duration:.01ms !important;
  scroll-behavior:auto !important;
}
html[data-stateflip-contrast="more"]{filter:contrast(1.35)}
html[data-stateflip-forced-colors="active"] body{
  background:#000 !important;
  color:#fff !important;
}
html[data-stateflip-forced-colors="active"] body button,
html[data-stateflip-forced-colors="active"] body input,
html[data-stateflip-forced-colors="active"] body a{
  background:#000 !important;
  color:#ff0 !important;
  border-color:#fff !important;
}
`;

interface FakeQuery {
  query: string;
  matches: boolean;
  listeners: Set<(event: MediaQueryListEvent) => void>;
  mql: MediaQueryList;
}

const MAX_TRACKED = 200;

const PREFERENCE_QUERY =
  /prefers-color-scheme|prefers-contrast|prefers-reduced-motion|forced-colors/;

/** The forced answer for a query, or null to use the real browser value. */
function forcedMatch(query: string, state: PreferenceState): boolean | null {
  const q = query.replace(/\s+/g, '').toLowerCase();
  if (q.includes('prefers-color-scheme:dark')) return state.darkMode || null;
  if (q.includes('prefers-color-scheme:light')) return state.darkMode ? false : null;
  if (q.includes('prefers-contrast:more')) return state.highContrast || null;
  if (q.includes('prefers-reduced-motion:reduce')) return state.reducedMotion || null;
  if (q.includes('forced-colors:active')) return state.forcedColors || null;
  return null;
}

/** Emulates dark mode, contrast, reduced motion, and forced colors for JS and CSS. */
export function createPreferencesModifier(): Modifier<PreferenceState> {
  let original: typeof window.matchMedia | null = null;
  let previousMatchMedia: PropertyDescriptor | undefined;
  let patchedMatchMedia: typeof window.matchMedia | undefined;
  let state: PreferenceState = {
    darkMode: false,
    highContrast: false,
    reducedMotion: false,
    forcedColors: false,
  };
  const fakes: FakeQuery[] = [];
  let style: HTMLStyleElement | null = null;

  const refresh = () => {
    for (const fake of fakes) {
      const next = forcedMatch(fake.query, state);
      const matches = next === null ? original!(fake.query).matches : next;
      if (matches === fake.matches) continue;
      fake.matches = matches;
      const event = { matches, media: fake.query } as MediaQueryListEvent;
      fake.listeners.forEach((listener) => listener(event));
      fake.mql.onchange?.(event);
    }
  };

  const applyAttrs = () => {
    const html = document.documentElement;
    if (state.darkMode) html.dataset.stateflipScheme = 'dark';
    else delete html.dataset.stateflipScheme;
    if (state.highContrast) html.dataset.stateflipContrast = 'more';
    else delete html.dataset.stateflipContrast;
    if (state.reducedMotion) html.dataset.stateflipMotion = 'reduce';
    else delete html.dataset.stateflipMotion;
    if (state.forcedColors) html.dataset.stateflipForcedColors = 'active';
    else delete html.dataset.stateflipForcedColors;
  };

  return {
    apply(next) {
      state = next;
      if (!original) {
        previousMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
        original =
          typeof window.matchMedia === 'function'
            ? window.matchMedia.bind(window)
            : (query: string) =>
                ({
                  matches: false,
                  media: query,
                  onchange: null,
                  addListener() {},
                  removeListener() {},
                  addEventListener() {},
                  removeEventListener() {},
                  dispatchEvent() {
                    return false;
                  },
                }) as MediaQueryList;
        style = document.createElement('style');
        style.id = STYLE_ID;
        style.setAttribute('data-stateflip-ignore', '');
        style.textContent = CSS;
        document.head.appendChild(style);
        patchedMatchMedia = (query: string) => {
          if (!PREFERENCE_QUERY.test(query.toLowerCase())) return original!(query);
          const listeners = new Set<(event: MediaQueryListEvent) => void>();
          const current = () => forcedMatch(query, state) ?? original!(query).matches;
          const fake: FakeQuery = {
            query,
            matches: current(),
            listeners,
            mql: null as unknown as MediaQueryList,
          };
          const mql = {
            media: query,
            get matches() {
              return fake.matches;
            },
            onchange: null as ((event: MediaQueryListEvent) => void) | null,
            addListener(cb: (event: MediaQueryListEvent) => void) {
              listeners.add(cb);
            },
            removeListener(cb: (event: MediaQueryListEvent) => void) {
              listeners.delete(cb);
            },
            addEventListener(_type: string, cb: EventListener) {
              listeners.add(cb as (event: MediaQueryListEvent) => void);
            },
            removeEventListener(_type: string, cb: EventListener) {
              listeners.delete(cb as (event: MediaQueryListEvent) => void);
            },
            dispatchEvent() {
              return true;
            },
          } as MediaQueryList;
          fake.mql = mql;
          fakes.push(fake);
          if (fakes.length > MAX_TRACKED) fakes.shift();
          return mql;
        };
        window.matchMedia = patchedMatchMedia;
      }
      applyAttrs();
      refresh();
    },
    cleanup() {
      if (!original) return;
      state = {
        darkMode: false,
        highContrast: false,
        reducedMotion: false,
        forcedColors: false,
      };
      applyAttrs();
      if (window.matchMedia === patchedMatchMedia) {
        if (previousMatchMedia)
          Object.defineProperty(window, 'matchMedia', previousMatchMedia);
        else Reflect.deleteProperty(window, 'matchMedia');
      }
      refresh();
      original = null;
      previousMatchMedia = undefined;
      patchedMatchMedia = undefined;
      fakes.length = 0;
      style?.remove();
      style = null;
    },
  };
}
