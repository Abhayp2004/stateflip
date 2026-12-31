import type { StateFlipStore } from '../core/store';
import { DEFAULT_MODIFIERS, type Modifiers, type NetworkOptions } from '../core/types';
import { createCpuModifier, createSkeletonModifier } from './device';
import { createFontScaleModifier } from './fontScale';
import { createLayoutModifier, viewportWidth } from './layout';
import { createLocaleModifier } from './locale';
import { germanExpand, pseudoLocalize, createTextModifier } from './longText';
import { createNetworkModifier } from './network';
import { createPreferencesModifier } from './preferences';
import { createRtlModifier } from './rtl';

function textMode(modifiers: Modifiers): 'off' | 'long' | 'german' {
  if (modifiers.germanText) return 'german';
  if (modifiers.longText) return 'long';
  return 'off';
}

function layoutActive(modifiers: Modifiers): boolean {
  return (
    modifiers.viewport !== 'full' || modifiers.zoom !== 1 || modifiers.highlightOverflow
  );
}

function prefsActive(modifiers: Modifiers): boolean {
  return (
    modifiers.darkMode ||
    modifiers.highContrast ||
    modifiers.reducedMotion ||
    modifiers.forcedColors ||
    // matchMedia has to agree with the emulated viewport.
    modifiers.viewport !== 'full'
  );
}

function networkActive(modifiers: Modifiers): boolean {
  return modifiers.network !== 'normal' || modifiers.networkRules.length > 0;
}

/** Applies the store's global modifiers to the page as they change. Returns a full cleanup. */
export function startModifiers(
  store: StateFlipStore,
  network: NetworkOptions = {},
): () => void {
  const rtl = createRtlModifier();
  const text = createTextModifier();
  const fontScale = createFontScaleModifier();
  const net = createNetworkModifier(network);
  const layout = createLayoutModifier();
  const prefs = createPreferencesModifier();
  const locale = createLocaleModifier();
  const cpu = createCpuModifier();
  const skeletons = createSkeletonModifier();
  let prev: Modifiers = DEFAULT_MODIFIERS;
  let prevText: 'off' | 'long' | 'german' = 'off';

  const sync = () => {
    const next = store.getSnapshot().modifiers;
    if (next === prev) return;

    if (next.rtl !== prev.rtl) {
      if (next.rtl) rtl.apply();
      else rtl.cleanup();
    }

    const nextText = textMode(next);
    if (nextText !== prevText) {
      text.cleanup();
      if (nextText === 'long') text.apply(pseudoLocalize);
      if (nextText === 'german') text.apply(germanExpand);
      prevText = nextText;
    }

    if (next.fontScale !== prev.fontScale) {
      if (next.fontScale === 1) fontScale.cleanup();
      else fontScale.apply(next.fontScale);
    }

    if (next.network !== prev.network || next.networkRules !== prev.networkRules) {
      if (!networkActive(next)) net.cleanup();
      else net.apply({ mode: next.network, rules: next.networkRules });
    }

    if (
      next.viewport !== prev.viewport ||
      next.zoom !== prev.zoom ||
      next.highlightOverflow !== prev.highlightOverflow
    ) {
      if (!layoutActive(next)) layout.cleanup();
      else
        layout.apply({
          viewport: next.viewport,
          zoom: next.zoom,
          highlightOverflow: next.highlightOverflow,
        });
    }

    if (
      next.darkMode !== prev.darkMode ||
      next.highContrast !== prev.highContrast ||
      next.reducedMotion !== prev.reducedMotion ||
      next.forcedColors !== prev.forcedColors ||
      next.viewport !== prev.viewport
    ) {
      if (!prefsActive(next)) prefs.cleanup();
      else
        prefs.apply({
          darkMode: next.darkMode,
          highContrast: next.highContrast,
          reducedMotion: next.reducedMotion,
          forcedColors: next.forcedColors,
          width: viewportWidth(next.viewport),
        });
    }

    if (next.locale !== prev.locale) {
      if (next.locale === 'off') locale.cleanup();
      else locale.apply(next.locale);
    }

    if (next.cpuThrottle !== prev.cpuThrottle) {
      if (next.cpuThrottle === 1) cpu.cleanup();
      else cpu.apply(next.cpuThrottle);
    }

    if (next.skeletonTiming !== prev.skeletonTiming) {
      if (next.skeletonTiming) skeletons.apply();
      else skeletons.cleanup();
    }

    prev = next;
  };

  sync();
  const unsubscribe = store.subscribe(sync);
  return () => {
    unsubscribe();
    text.cleanup();
    rtl.cleanup();
    fontScale.cleanup();
    net.cleanup();
    layout.cleanup();
    prefs.cleanup();
    locale.cleanup();
    cpu.cleanup();
    skeletons.cleanup();
  };
}
