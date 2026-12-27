import {
  DEFAULT_MODIFIERS,
  UI_STATES,
  type ComponentEntry,
  type ForcedState,
  type Modifiers,
  type PersistedState,
  type StoreSnapshot,
  type UIStateName,
} from './types';

export interface RegisterOptions {
  label?: string;
  states?: readonly UIStateName[];
}

interface Registration {
  label: string | undefined;
  states: readonly UIStateName[];
}

export interface StateFlipStore {
  subscribe(listener: () => void): () => void;
  getSnapshot(): StoreSnapshot;
  getOverride(id: string): ForcedState | null;
  /** Registers one mounted instance. Returns the matching unregister function. */
  register(id: string, options?: RegisterOptions): () => void;
  setOverride(id: string, state: UIStateName | null): void;
  setModifier<K extends keyof Modifiers>(key: K, value: Modifiers[K]): void;
  hydrate(state: Partial<PersistedState>): void;
  resetAll(): void;
  getPersistedState(): PersistedState;
}

function cloneModifiers(modifiers: Modifiers): Modifiers {
  return {
    ...DEFAULT_MODIFIERS,
    ...modifiers,
    networkRules: (modifiers.networkRules ?? []).map((rule) => ({ ...rule })),
  };
}

export function countActive(snapshot: PersistedState): number {
  const m = snapshot.modifiers;
  return (
    Object.keys(snapshot.overrides).length +
    (m.rtl ? 1 : 0) +
    (m.longText ? 1 : 0) +
    (m.fontScale !== 1 ? 1 : 0) +
    (m.network !== 'normal' ? 1 : 0) +
    m.networkRules.length +
    (m.dataStress !== 'off' ? 1 : 0) +
    (m.viewport !== 'full' ? 1 : 0) +
    (m.zoom !== 1 ? 1 : 0) +
    (m.highlightOverflow ? 1 : 0) +
    (m.darkMode ? 1 : 0) +
    (m.highContrast ? 1 : 0) +
    (m.reducedMotion ? 1 : 0) +
    (m.forcedColors ? 1 : 0) +
    (m.locale !== 'off' ? 1 : 0) +
    (m.germanText ? 1 : 0) +
    (m.cpuThrottle !== 1 ? 1 : 0) +
    (m.skeletonTiming ? 1 : 0)
  );
}

export function createStore(): StateFlipStore {
  const listeners = new Set<() => void>();
  // Several instances may share an id (lists, StrictMode double mounts), so we track each one.
  const registry = new Map<string, Set<Registration>>();
  let overrides: Record<string, ForcedState> = {};
  let modifiers: Modifiers = cloneModifiers(DEFAULT_MODIFIERS);
  let snapshot: StoreSnapshot = build();

  function build(): StoreSnapshot {
    const components: ComponentEntry[] = [];
    for (const [id, regs] of registry) {
      if (regs.size === 0) continue;
      let label: string | undefined;
      const states = new Set<UIStateName>();
      for (const reg of regs) {
        label ??= reg.label;
        reg.states.forEach((s) => states.add(s));
      }
      components.push({
        id,
        label: label ?? id,
        states: UI_STATES.filter((s) => states.has(s)),
        mounted: regs.size,
      });
    }
    components.sort((a, b) => a.label.localeCompare(b.label));
    return { components, overrides, modifiers };
  }

  function emit() {
    snapshot = build();
    // One throwing subscriber must not stop the others: the persistence listener is
    // registered first, so a failure there would otherwise skip the modifier sync.
    // The error is re-thrown asynchronously so it stays visible in development.
    listeners.forEach((l) => {
      try {
        l();
      } catch (err) {
        setTimeout(() => {
          throw err;
        });
      }
    });
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
    getOverride: (id) => overrides[id] ?? null,
    register(id, options = {}) {
      const reg: Registration = {
        label: options.label,
        states: options.states?.length ? options.states : UI_STATES,
      };
      let regs = registry.get(id);
      if (!regs) {
        regs = new Set();
        registry.set(id, regs);
      }
      regs.add(reg);
      emit();
      let active = true;
      return () => {
        if (!active) return;
        active = false;
        const current = registry.get(id);
        if (!current) return;
        current.delete(reg);
        if (current.size === 0) registry.delete(id);
        emit();
      };
    },
    setOverride(id, state) {
      if (state === null || state === 'success') {
        if (!(id in overrides)) return;
        const next = { ...overrides };
        delete next[id];
        overrides = next;
      } else {
        if (overrides[id] === state) return;
        overrides = { ...overrides, [id]: state };
      }
      emit();
    },
    setModifier(key, value) {
      if (modifiers[key] === value) return;
      modifiers = { ...modifiers, [key]: value };
      emit();
    },
    hydrate(state) {
      if (state.overrides) overrides = { ...state.overrides };
      if (state.modifiers) modifiers = cloneModifiers(state.modifiers);
      emit();
    },
    resetAll() {
      overrides = {};
      modifiers = cloneModifiers(DEFAULT_MODIFIERS);
      emit();
    },
    getPersistedState: () => ({ overrides, modifiers }),
  };
}
