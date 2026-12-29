import {
  CPU_LEVELS,
  DATA_STRESS_MODES,
  DEFAULT_MODIFIERS,
  FONT_SCALES,
  LOCALES,
  NETWORK_ACTIONS,
  VIEWPORTS,
  ZOOMS,
  type CpuThrottle,
  type DataStress,
  type ForcedState,
  type Modifiers,
  type NetworkAction,
  type NetworkRule,
  type PersistedState,
  type ViewportPreset,
  type ZoomLevel,
} from './types';

export const STORAGE_KEY = 'stateflip:v1';
export const PANEL_STORAGE_KEY = 'stateflip:v1:panel';
export const URL_PARAM = 'uistate';

const STATE_CODES: Record<ForcedState, string> = {
  loading: 'l',
  empty: 'e',
  error: 'x',
  partial: 'p',
};
const CODE_STATES: Record<string, ForcedState> = {
  l: 'loading',
  e: 'empty',
  x: 'error',
  p: 'partial',
};
const NETWORK_CODES = { slow: 's', fail: 'f' } as const;
const ACTION_CODES: Record<NetworkAction, string> = {
  delay: 'd',
  '500': '5',
  timeout: 't',
  empty: 'e',
  malformed: 'm',
};
const CODE_ACTIONS: Record<string, NetworkAction> = {
  d: 'delay',
  '5': '500',
  t: 'timeout',
  e: 'empty',
  m: 'malformed',
};

/** Compact wire format used in share links. Rule tuple: [id, pattern, action code, ms?]. */
interface Compact {
  o?: Record<string, string>;
  m?: {
    r?: 1;
    t?: 1;
    f?: number;
    n?: 's' | 'f';
    nr?: [string, string, string, number?][];
    d?: string;
    vp?: string;
    z?: number;
    h?: 1;
    dk?: 1;
    c?: 1;
    rm?: 1;
    fc?: 1;
    l?: string;
    g?: 1;
    cpu?: number;
    sk?: 1;
  };
}

export function isEmptyState(state: PersistedState): boolean {
  const m = state.modifiers;
  return (
    Object.keys(state.overrides).length === 0 &&
    !m.rtl &&
    !m.longText &&
    m.fontScale === 1 &&
    m.network === 'normal' &&
    m.networkRules.length === 0 &&
    m.dataStress === 'off' &&
    m.viewport === 'full' &&
    m.zoom === 1 &&
    !m.highlightOverflow &&
    !m.darkMode &&
    !m.highContrast &&
    !m.reducedMotion &&
    !m.forcedColors &&
    m.locale === 'off' &&
    !m.germanText &&
    m.cpuThrottle === 1 &&
    !m.skeletonTiming
  );
}

function toBase64Url(text: string): string {
  let binary = '';
  new TextEncoder().encode(text).forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): string {
  let base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) base64 += '=';
  const binary = atob(base64);
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}

function sanitize(overrides: unknown, modifiers: unknown): PersistedState {
  const out: PersistedState = { overrides: {}, modifiers: { ...DEFAULT_MODIFIERS } };
  if (overrides && typeof overrides === 'object') {
    for (const [id, state] of Object.entries(overrides)) {
      if (typeof state === 'string' && state in STATE_CODES) {
        out.overrides[id] = state as ForcedState;
      }
    }
  }
  if (modifiers && typeof modifiers === 'object') {
    const m = modifiers as Partial<Record<keyof Modifiers, unknown>>;
    out.modifiers.rtl = m.rtl === true;
    out.modifiers.longText = m.longText === true;
    if (FONT_SCALES.includes(m.fontScale as Modifiers['fontScale'])) {
      out.modifiers.fontScale = m.fontScale as Modifiers['fontScale'];
    }
    if (m.network === 'slow' || m.network === 'fail') out.modifiers.network = m.network;
    out.modifiers.networkRules = sanitizeRules(m.networkRules);
    if (DATA_STRESS_MODES.includes(m.dataStress as DataStress)) {
      out.modifiers.dataStress = m.dataStress as DataStress;
    }
    if (VIEWPORTS.includes(m.viewport as ViewportPreset)) {
      out.modifiers.viewport = m.viewport as ViewportPreset;
    }
    if (ZOOMS.includes(m.zoom as ZoomLevel)) out.modifiers.zoom = m.zoom as ZoomLevel;
    out.modifiers.highlightOverflow = m.highlightOverflow === true;
    out.modifiers.darkMode = m.darkMode === true;
    out.modifiers.highContrast = m.highContrast === true;
    out.modifiers.reducedMotion = m.reducedMotion === true;
    out.modifiers.forcedColors = m.forcedColors === true;
    if (LOCALES.includes(m.locale as Modifiers['locale'])) {
      out.modifiers.locale = m.locale as Modifiers['locale'];
    }
    out.modifiers.germanText = m.germanText === true;
    if (CPU_LEVELS.includes(m.cpuThrottle as CpuThrottle)) {
      out.modifiers.cpuThrottle = m.cpuThrottle as CpuThrottle;
    }
    out.modifiers.skeletonTiming = m.skeletonTiming === true;
  }
  return out;
}

function sanitizeRules(value: unknown): NetworkRule[] {
  if (!Array.isArray(value)) return [];
  const out: NetworkRule[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue;
    const rule = raw as Partial<NetworkRule>;
    if (
      typeof rule.pattern !== 'string' ||
      !NETWORK_ACTIONS.includes(rule.action as NetworkAction)
    ) {
      continue;
    }
    const next: NetworkRule = {
      id:
        typeof rule.id === 'string' && rule.id ? rule.id.slice(0, 40) : `r${out.length}`,
      pattern: rule.pattern.slice(0, 200),
      action: rule.action as NetworkAction,
    };
    if (typeof rule.ms === 'number' && rule.ms >= 0 && rule.ms <= 120_000)
      next.ms = rule.ms;
    out.push(next);
    if (out.length >= 20) break;
  }
  return out;
}

export function encodeState(state: PersistedState): string {
  const compact: Compact = {};
  const ids = Object.keys(state.overrides);
  if (ids.length) {
    compact.o = {};
    for (const id of ids) compact.o[id] = STATE_CODES[state.overrides[id]!];
  }
  const m = state.modifiers;
  const cm: NonNullable<Compact['m']> = {};
  if (m.rtl) cm.r = 1;
  if (m.longText) cm.t = 1;
  if (m.fontScale !== 1) cm.f = m.fontScale;
  if (m.network !== 'normal') cm.n = NETWORK_CODES[m.network];
  if (m.networkRules.length) {
    cm.nr = m.networkRules.map((rule) => {
      const tuple: [string, string, string, number?] = [
        rule.id,
        rule.pattern,
        ACTION_CODES[rule.action],
      ];
      if (rule.ms !== undefined) tuple[3] = rule.ms;
      return tuple;
    });
  }
  if (m.dataStress !== 'off') cm.d = m.dataStress;
  if (m.viewport !== 'full') cm.vp = m.viewport;
  if (m.zoom !== 1) cm.z = m.zoom;
  if (m.highlightOverflow) cm.h = 1;
  if (m.darkMode) cm.dk = 1;
  if (m.highContrast) cm.c = 1;
  if (m.reducedMotion) cm.rm = 1;
  if (m.forcedColors) cm.fc = 1;
  if (m.locale !== 'off') cm.l = m.locale;
  if (m.germanText) cm.g = 1;
  if (m.cpuThrottle !== 1) cm.cpu = m.cpuThrottle;
  if (m.skeletonTiming) cm.sk = 1;
  if (Object.keys(cm).length) compact.m = cm;
  return toBase64Url(JSON.stringify(compact));
}

export function decodeState(value: string): PersistedState | null {
  try {
    const compact = JSON.parse(fromBase64Url(value)) as Compact;
    if (!compact || typeof compact !== 'object') return null;
    const overrides: Record<string, string> = {};
    for (const [id, code] of Object.entries(compact.o ?? {})) {
      const state = CODE_STATES[code];
      if (state) overrides[id] = state;
    }
    const m = compact.m ?? {};
    const networkRules = (m.nr ?? []).flatMap((tuple, index) => {
      const [id, pattern, code, ms] = tuple ?? [];
      const action = CODE_ACTIONS[code ?? ''];
      if (!action || typeof pattern !== 'string') return [];
      const rule: NetworkRule = {
        id: typeof id === 'string' && id ? id : `r${index}`,
        pattern,
        action,
      };
      if (typeof ms === 'number') rule.ms = ms;
      return [rule];
    });
    return sanitize(overrides, {
      rtl: m.r === 1,
      longText: m.t === 1,
      fontScale: m.f ?? 1,
      network: m.n === 's' ? 'slow' : m.n === 'f' ? 'fail' : 'normal',
      networkRules,
      dataStress: m.d,
      viewport: m.vp,
      zoom: m.z ?? 1,
      highlightOverflow: m.h === 1,
      darkMode: m.dk === 1,
      highContrast: m.c === 1,
      reducedMotion: m.rm === 1,
      forcedColors: m.fc === 1,
      locale: m.l,
      germanText: m.g === 1,
      cpuThrottle: m.cpu,
      skeletonTiming: m.sk === 1,
    });
  } catch {
    return null;
  }
}

export function getStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function loadFromStorage(
  storage: Storage | null = getStorage(),
): PersistedState | null {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      v?: number;
      overrides?: unknown;
      modifiers?: unknown;
    };
    if (parsed?.v !== 1) return null;
    return sanitize(parsed.overrides, parsed.modifiers);
  } catch {
    return null;
  }
}

export function saveToStorage(
  state: PersistedState,
  storage: Storage | null = getStorage(),
) {
  try {
    if (!storage) return;
    if (isEmptyState(state)) storage.removeItem(STORAGE_KEY);
    else storage.setItem(STORAGE_KEY, JSON.stringify({ v: 1, ...state }));
  } catch {
    // Storage can be full or blocked (private mode); persistence is best effort.
  }
}

export function readUrlState(href: string): PersistedState | null {
  try {
    const value = new URL(href).searchParams.get(URL_PARAM);
    return value ? decodeState(value) : null;
  } catch {
    return null;
  }
}

/** The URL param wins over localStorage. */
export function loadInitialState(
  href: string,
  storage: Storage | null = getStorage(),
): PersistedState | null {
  return readUrlState(href) ?? loadFromStorage(storage);
}

export function buildShareUrl(href: string, state: PersistedState): string {
  const url = new URL(href);
  if (isEmptyState(state)) url.searchParams.delete(URL_PARAM);
  else url.searchParams.set(URL_PARAM, encodeState(state));
  return url.toString();
}

/**
 * Local dev hosts: localhost, loopback addresses and `.local`/`.localhost` names.
 * Deliberately NOT local: private LAN addresses (192.168.*, 10.*, 172.16-31.*). A
 * teammate on the same network can genuinely open those, so an absolute URL is
 * more useful there than a bare path.
 */
export function isLocalOrigin(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.local') ||
    host.endsWith('.localhost')
  );
}

export interface ShareTarget {
  value: string;
  relative: boolean;
}

/**
 * A share link presented for copying. On a local dev host, a path (no origin)
 * is portable across any port or host a teammate might run the same app on;
 * elsewhere the absolute URL is more useful, so it is returned as-is.
 */
export function shareTarget(href: string, state: PersistedState): ShareTarget {
  try {
    const absolute = buildShareUrl(href, state);
    try {
      const url = new URL(absolute);
      if (isLocalOrigin(url.hostname)) {
        return { value: `${url.pathname}${url.search}${url.hash}`, relative: true };
      }
    } catch {
      // Could not re-parse the absolute URL; fall through and return it as-is.
    }
    return { value: absolute, relative: false };
  } catch {
    // Malformed href: buildShareUrl itself cannot run. Never throw from a devtool.
    return { value: href, relative: false };
  }
}

/** Keeps an existing `?uistate=` param in sync so a stale link does not re-force old states on reload. */
export function syncUrlParam(state: PersistedState) {
  if (typeof window === 'undefined') return;
  const current = new URL(window.location.href);
  if (!current.searchParams.has(URL_PARAM)) return;
  const next = buildShareUrl(current.toString(), state);
  if (next !== current.toString()) {
    try {
      window.history.replaceState(window.history.state, '', next);
    } catch {
      // Safari throws SecurityError past ~100 replaceState calls per 30s, which a
      // sweep can reach. A share link that falls out of sync beats a thrown error.
    }
  }
}
