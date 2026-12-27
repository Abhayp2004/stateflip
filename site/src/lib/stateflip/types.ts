export const UI_STATES = [
  "natural",
  "loading",
  "empty",
  "error",
  "success",
  "partial",
] as const;

export type UIState = (typeof UI_STATES)[number];

export const FORCED_STATES = UI_STATES.filter((s) => s !== "natural");
export type ForcedState = Exclude<UIState, "natural">;

export const FONT_SCALES = [100, 125, 150] as const;
export type FontScale = (typeof FONT_SCALES)[number];

export const NETWORK_MODES = ["normal", "slow", "fail"] as const;
export type NetworkMode = (typeof NETWORK_MODES)[number];

export type GlobalToggles = {
  rtl: boolean;
  longText: boolean;
  fontScale: FontScale;
  network: NetworkMode;
};

export type ComponentEntry = {
  id: string;
  label: string;
};

export type PersistedFlip = {
  forced: Record<string, UIState>;
  pageForced: UIState;
  globals: GlobalToggles;
};

export const DEFAULT_GLOBALS: GlobalToggles = {
  rtl: false,
  longText: false,
  fontScale: 100,
  network: "normal",
};

// Namespaced away from the package's own `stateflip:v1`, whose shape is different.
export const STORAGE_KEY = "stateflip:site:v1";
