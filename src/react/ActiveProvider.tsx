import { Fragment, useEffect, useState, useSyncExternalStore } from 'react';
import { loadInitialState, saveToStorage, syncUrlParam } from '../core/persistence';
import { createStore } from '../core/store';
import { startModifiers } from '../modifiers/controller';
import { Overlay } from '../overlay/Overlay';
import { resetReports } from '../workflow/reports';
import { StoreContext, useIsomorphicLayoutEffect } from './context';
import type { StateFlipProviderProps } from './props';

const DEFAULT_SHORTCUT = 'ctrl+shift+u';

export function ActiveProvider({
  children,
  shortcut = DEFAULT_SHORTCUT,
  persist = true,
  defaultOpen = false,
  network,
  routeKey,
  overlay = true,
}: StateFlipProviderProps) {
  const [store] = useState(createStore);

  useEffect(() => {
    resetReports();
  }, [routeKey]);

  // Layout effect so persisted states apply before the first paint.
  useIsomorphicLayoutEffect(() => {
    if (!persist) return;
    const initial = loadInitialState(window.location.href);
    if (initial) store.hydrate(initial);

    let last = store.getPersistedState();
    return store.subscribe(() => {
      const next = store.getPersistedState();
      if (next.overrides === last.overrides && next.modifiers === last.modifiers) return;
      last = next;
      saveToStorage(next);
      syncUrlParam(next);
    });
  }, [store, persist]);

  const slowDelay = network?.slowDelay;
  const failMode = network?.failMode;
  useEffect(
    () => startModifiers(store, { slowDelay, failMode }),
    [store, slowDelay, failMode],
  );

  // Formatting happens during render, so a locale switch remounts the app to re-format.
  const locale = useSyncExternalStore(
    store.subscribe,
    () => store.getSnapshot().modifiers.locale,
    () => 'off',
  );

  return (
    <StoreContext.Provider value={store}>
      <Fragment key={locale}>{children}</Fragment>
      {overlay && <Overlay store={store} shortcut={shortcut} defaultOpen={defaultOpen} />}
    </StoreContext.Provider>
  );
}
