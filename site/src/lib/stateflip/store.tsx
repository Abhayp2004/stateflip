"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { decodeShare, encodeShare, shareUrl } from "./share";
import {
  DEFAULT_GLOBALS,
  STORAGE_KEY,
  type ComponentEntry,
  type GlobalToggles,
  type PersistedFlip,
  type UIState,
} from "./types";

type PersistMode = "none" | "local" | "url";

type Store = {
  forced: Record<string, UIState>;
  pageForced: UIState;
  globals: GlobalToggles;
  overlayOpen: boolean;
  collapsed: boolean;
  selectedId: string | null;
  components: ComponentEntry[];
  persist: PersistMode;
  register: (entry: ComponentEntry) => void;
  unregister: (id: string) => void;
  setForced: (id: string, state: UIState) => void;
  setPageForced: (state: UIState) => void;
  setGlobals: (patch: Partial<GlobalToggles>) => void;
  setOverlayOpen: (open: boolean) => void;
  toggleOverlay: () => void;
  setCollapsed: (collapsed: boolean) => void;
  setSelectedId: (id: string | null) => void;
  resolve: (id: string) => UIState;
  snapshot: () => PersistedFlip;
  copyShareLink: () => Promise<string>;
  reset: () => void;
};

const StateFlipContext = createContext<Store | null>(null);

function readLocal(): PersistedFlip | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedFlip;
  } catch {
    return null;
  }
}

function writeLocal(state: PersistedFlip) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* quota */
  }
}

export function StateFlipProvider({
  children,
  persist = "local",
  defaultOpen = false,
}: {
  children: ReactNode;
  persist?: PersistMode;
  defaultOpen?: boolean;
}) {
  const [forced, setForcedMap] = useState<Record<string, UIState>>({});
  const [pageForced, setPageForcedState] = useState<UIState>("natural");
  const [globals, setGlobalsState] = useState<GlobalToggles>(DEFAULT_GLOBALS);
  const [overlayOpen, setOverlayOpen] = useState(defaultOpen);
  const [collapsed, setCollapsed] = useState(!defaultOpen);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [components, setComponents] = useState<ComponentEntry[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const counts = useRef<Record<string, number>>({});

  const snapshot = useCallback((): PersistedFlip => {
    return { forced, pageForced, globals };
  }, [forced, pageForced, globals]);

  useEffect(() => {
    // Restore before persisting. A deferred update survives Strict Mode's
    // setup/cleanup replay without overwriting incoming share links.
    const fromUrl = persist === "url" ? decodeShare(window.location.search) : null;
    const fromLocal = persist === "none" ? null : readLocal();
    const source = fromUrl ?? fromLocal;
    const timer = window.setTimeout(() => {
      if (source?.forced) setForcedMap(source.forced);
      if (source?.pageForced) setPageForcedState(source.pageForced);
      if (source?.globals) setGlobalsState({ ...DEFAULT_GLOBALS, ...source.globals });
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [persist]);

  useEffect(() => {
    if (!hydrated || persist === "none") return;
    const next = snapshot();
    writeLocal(next);
    if (persist === "url") {
      const url = new URL(window.location.href);
      const params = new URLSearchParams(encodeShare(next));
      for (const key of ["uistate", "rtl", "long", "scale", "net"]) {
        const value = params.get(key);
        if (value === null) url.searchParams.delete(key);
        else url.searchParams.set(key, value);
      }
      if (url.href !== window.location.href) window.history.replaceState(null, "", url.href);
    }
  }, [snapshot, persist, hydrated]);

  const openRef = useRef(overlayOpen);
  useEffect(() => {
    openRef.current = overlayOpen;
  }, [overlayOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const isToggle =
        event.shiftKey &&
        event.key.toLowerCase() === "u" &&
        (event.ctrlKey || event.metaKey);
      if (!isToggle || event.repeat || event.defaultPrevented) return;
      const path = event.composedPath();
      // The shortcut always carries Ctrl or Meta, so it can still close the open panel
      // from its own search box — matching the package overlay's behaviour.
      const fromOverlay = path.some(
        node => node instanceof HTMLElement && node.hasAttribute("data-stateflip-host"),
      );
      const target = path[0];
      if (
        !(fromOverlay && openRef.current) &&
        target instanceof HTMLElement &&
        (target.isContentEditable || target.matches("input, textarea, select"))
      ) {
        return;
      }
      event.preventDefault();
      setCollapsed(false);
      setOverlayOpen(open => !open);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const register = useCallback((entry: ComponentEntry) => {
    counts.current[entry.id] = (counts.current[entry.id] ?? 0) + 1;
    setComponents((list) => {
      if (list.some((c) => c.id === entry.id)) return list;
      return [...list, entry];
    });
    setSelectedId((current) => current ?? entry.id);
  }, []);

  const unregister = useCallback((id: string) => {
    counts.current[id] = Math.max(0, (counts.current[id] ?? 1) - 1);
    if (counts.current[id] > 0) return;
    setComponents((list) => list.filter((c) => c.id !== id));
  }, []);

  const setForced = useCallback((id: string, state: UIState) => {
    setForcedMap((map) => {
      if (state === "natural") {
        const next = { ...map };
        delete next[id];
        return next;
      }
      return { ...map, [id]: state };
    });
  }, []);

  const setPageForced = useCallback((state: UIState) => {
    setPageForcedState(state);
  }, []);

  const setGlobals = useCallback((patch: Partial<GlobalToggles>) => {
    setGlobalsState((g) => ({ ...g, ...patch }));
  }, []);

  const toggleOverlay = useCallback(() => {
    setCollapsed(false);
    setOverlayOpen(open => !open);
  }, []);

  const resolve = useCallback(
    (id: string): UIState => {
      const local = forced[id];
      if (local && local !== "natural") return local;
      if (pageForced !== "natural") return pageForced;
      return "natural";
    },
    [forced, pageForced],
  );

  const copyShareLink = useCallback(async () => {
    const url = shareUrl(snapshot());
    await navigator.clipboard.writeText(url);
    return url;
  }, [snapshot]);

  const reset = useCallback(() => {
    setForcedMap({});
    setPageForcedState("natural");
    setGlobalsState(DEFAULT_GLOBALS);
  }, []);

  const value = useMemo<Store>(
    () => ({
      forced,
      pageForced,
      globals,
      overlayOpen,
      collapsed,
      selectedId,
      components,
      persist,
      register,
      unregister,
      setForced,
      setPageForced,
      setGlobals,
      setOverlayOpen,
      toggleOverlay,
      setCollapsed,
      setSelectedId,
      resolve,
      snapshot,
      copyShareLink,
      reset,
    }),
    [
      forced,
      pageForced,
      globals,
      overlayOpen,
      collapsed,
      selectedId,
      components,
      persist,
      register,
      unregister,
      setForced,
      setPageForced,
      setGlobals,
      toggleOverlay,
      resolve,
      snapshot,
      copyShareLink,
      reset,
    ],
  );

  return (
    <StateFlipContext.Provider value={value}>

      {children}

    </StateFlipContext.Provider>
  );
}

export function useStateFlip() {
  const ctx = useContext(StateFlipContext);
  if (!ctx) {
    throw new Error("useStateFlip must run inside StateFlipProvider");
  }
  return ctx;
}

export function useOptionalStateFlip() {
  return useContext(StateFlipContext);
}
