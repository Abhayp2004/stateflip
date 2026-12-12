export const UI_STATES = ['loading', 'empty', 'error', 'success', 'partial'] as const;

export type UIStateName = (typeof UI_STATES)[number];

/** A state that changes values. `success` means "real values", so it is never stored as an override. */
export type ForcedState = Exclude<UIStateName, 'success'>;

export const FORCED_STATES: readonly ForcedState[] = [
  'loading',
  'empty',
  'error',
  'partial',
];

export type FontScale = 1 | 1.25 | 1.5;
export const FONT_SCALES: readonly FontScale[] = [1, 1.25, 1.5];

export type NetworkMode = 'normal' | 'slow' | 'fail';
export const NETWORK_MODES: readonly NetworkMode[] = ['normal', 'slow', 'fail'];

export const NETWORK_ACTIONS = ['delay', '500', 'timeout', 'empty', 'malformed'] as const;
export type NetworkAction = (typeof NETWORK_ACTIONS)[number];

/** A URL pattern (`*` wildcard) and what matching fetch/XHR calls should do. */
export interface NetworkRule {
  id: string;
  pattern: string;
  action: NetworkAction;
  /** Used by `delay` and `timeout`, in milliseconds. */
  ms?: number;
}

export const DATA_STRESS_MODES = [
  'off',
  'zero',
  'one',
  'thousand',
  'nulls',
  'emoji',
  'longWords',
] as const;
export type DataStress = (typeof DATA_STRESS_MODES)[number];

export const VIEWPORTS = ['full', 'mobile', 'tablet', 'desktop'] as const;
export type ViewportPreset = (typeof VIEWPORTS)[number];

export const ZOOMS = [1, 1.25, 1.5, 1.75, 2] as const;
export type ZoomLevel = (typeof ZOOMS)[number];

export const CPU_LEVELS = [1, 4, 6] as const;
export type CpuThrottle = (typeof CPU_LEVELS)[number];

export const LOCALES = ['off', 'en-US', 'de-DE', 'ja-JP', 'ar-EG'] as const;
export type AppLocale = (typeof LOCALES)[number];

export interface Modifiers {
  rtl: boolean;
  longText: boolean;
  fontScale: FontScale;
  network: NetworkMode;
  networkRules: NetworkRule[];
  dataStress: DataStress;
  viewport: ViewportPreset;
  zoom: ZoomLevel;
  highlightOverflow: boolean;
  darkMode: boolean;
  highContrast: boolean;
  reducedMotion: boolean;
  forcedColors: boolean;
  locale: AppLocale;
  germanText: boolean;
  cpuThrottle: CpuThrottle;
  skeletonTiming: boolean;
}

export const DEFAULT_MODIFIERS: Modifiers = /* @__PURE__ */ Object.freeze({
  rtl: false,
  longText: false,
  fontScale: 1,
  network: 'normal',
  networkRules: [],
  dataStress: 'off',
  viewport: 'full',
  zoom: 1,
  highlightOverflow: false,
  darkMode: false,
  highContrast: false,
  reducedMotion: false,
  forcedColors: false,
  locale: 'off',
  germanText: false,
  cpuThrottle: 1,
  skeletonTiming: false,
});

export interface ComponentEntry {
  id: string;
  label: string;
  states: readonly UIStateName[];
  /** How many mounted instances currently use this id. */
  mounted: number;
}

export interface PersistedState {
  overrides: Record<string, ForcedState>;
  modifiers: Modifiers;
}

export interface StoreSnapshot extends PersistedState {
  /** Mounted components, sorted by label. */
  components: readonly ComponentEntry[];
}

export interface NetworkOptions {
  /** Delay added to every request in `slow` mode, in milliseconds. Default 3000. */
  slowDelay?: number;
  /** `reject` makes fetch reject like a dropped connection; `500` resolves with a 500 Response. Default `reject`. */
  failMode?: 'reject' | '500';
}

export interface UIStateMocks<D = unknown> {
  /** Data used for the `empty` state instead of the inferred empty value. */
  empty?: D;
  /** Error used for the `error` state. */
  error?: unknown;
  /** Data used for the `partial` state instead of the first item. */
  partial?: D;
}

export interface UIStateOptions<D = unknown> {
  /** Display name in the overlay. Defaults to the id. */
  label?: string;
  /** States this component supports. Defaults to all of them. */
  states?: readonly UIStateName[];
  mocks?: UIStateMocks<D>;
}

export interface UIStateValues {
  loading?: boolean;
  error?: unknown;
  data?: unknown;
}
