import { useContext, useSyncExternalStore } from 'react';
import { DEFAULT_MODIFIERS, type Modifiers } from '../core/types';
import { StoreContext } from './context';

const noopSubscribe = () => () => {};
const getDefault = () => DEFAULT_MODIFIERS;

/** The current global modifiers, or the defaults when StateFlip is off. */
export function useModifiers(): Modifiers {
  const store = useContext(StoreContext);
  return useSyncExternalStore(
    store ? store.subscribe : noopSubscribe,
    store ? () => store.getSnapshot().modifiers : getDefault,
    getDefault,
  );
}
