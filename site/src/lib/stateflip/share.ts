import {
  DEFAULT_GLOBALS,
  FONT_SCALES,
  NETWORK_MODES,
  UI_STATES,
  type FontScale,
  type GlobalToggles,
  type NetworkMode,
  type PersistedFlip,
  type UIState,
} from "./types";

function isUIState(value: string): value is UIState {
  return (UI_STATES as readonly string[]).includes(value);
}

function isScale(value: string): boolean {
  return (FONT_SCALES as readonly number[]).includes(Number(value));
}

function isNetwork(value: string): value is NetworkMode {
  return (NETWORK_MODES as readonly string[]).includes(value);
}

export function encodeShare(state: PersistedFlip): string {
  const params = new URLSearchParams();
  const pairs = Object.entries(state.forced)
    .filter(([, s]) => s !== "natural")
    .map(([id, s]) => `${id}:${s}`);
  if (state.pageForced !== "natural") {
    pairs.unshift(`*:${state.pageForced}`);
  }
  if (pairs.length) params.set("uistate", pairs.join(","));
  if (state.globals.rtl) params.set("rtl", "1");
  if (state.globals.longText) params.set("long", "1");
  if (state.globals.fontScale !== 100) {
    params.set("scale", String(state.globals.fontScale));
  }
  if (state.globals.network !== "normal") {
    params.set("net", state.globals.network);
  }
  return params.toString();
}

export function decodeShare(search: string): Partial<PersistedFlip> | null {
  const raw = search.startsWith("?") ? search.slice(1) : search;
  if (!raw) return null;
  const params = new URLSearchParams(raw);
  const next: Partial<PersistedFlip> = {};
  const uistate = params.get("uistate");
  if (uistate) {
    const forced: Record<string, UIState> = {};
    let pageForced: UIState = "natural";
    for (const pair of uistate.split(",")) {
      const [id, state] = pair.split(":");
      if (!id || !state || !isUIState(state)) continue;
      if (id === "*") pageForced = state;
      else forced[id] = state;
    }
    next.forced = forced;
    next.pageForced = pageForced;
  }
  const globals: GlobalToggles = { ...DEFAULT_GLOBALS };
  if (params.get("rtl") === "1") globals.rtl = true;
  if (params.get("long") === "1") globals.longText = true;
  const scale = params.get("scale");
  if (scale && isScale(scale)) {
    globals.fontScale = Number(scale) as FontScale;
  }
  const net = params.get("net");
  if (net && isNetwork(net)) globals.network = net;
  if (
    globals.rtl ||
    globals.longText ||
    globals.fontScale !== 100 ||
    globals.network !== "normal"
  ) {
    next.globals = globals;
  }
  return Object.keys(next).length ? next : null;
}

export function shareUrl(state: PersistedFlip): string {
  if (typeof window === "undefined") return "";
  const qs = encodeShare(state);
  const url = new URL(window.location.href);
  url.search = qs;
  return url.toString();
}
