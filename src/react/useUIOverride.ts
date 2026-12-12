import { useContext, useEffect, useSyncExternalStore } from 'react';
import type { ForcedState, UIStateName } from '../core/types';
import { StoreContext } from './context';

const noopSubscribe = () => () => {};
const getNull = () => null;

/** Registers a component while mounted and returns its forced state, or null for real values. */
export function useUIOverride(
  id: string,
  label: string | undefined,
  states: readonly UIStateName[] | undefined,
): ForcedState | null {
  const store = useContext(StoreContext);
  const statesKey = states && states.length > 0 ? states.join(',') : '';

  const override = useSyncExternalStore(
    store ? store.subscribe : noopSubscribe,
    store ? () => store.getOverride(id) : getNull,
    getNull,
  );

  useEffect(() => {
    if (!store) return;
    return store.register(id, {
      label,
      states: statesKey ? (statesKey.split(',') as UIStateName[]) : undefined,
    });
  }, [store, id, label, statesKey]);

  if (override === null) return null;
  if (statesKey && !statesKey.split(',').includes(override)) return null;
  return override;
}
