import { useRef } from 'react';
import { applyState, forcedError } from '../core/applyState';
import { stressData } from '../core/dataStress';
import type {
  DataStress,
  ForcedState,
  UIStateMocks,
  UIStateOptions,
  UIStateValues,
} from '../core/types';
import { useModifiers } from './useModifiers';
import { useUIOverride } from './useUIOverride';

function shallowEqual(a: object | undefined, b: object | undefined): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) return false;
  return ka.every((k) =>
    Object.is((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]),
  );
}

interface Cache<T> {
  state: ForcedState | null;
  stress: DataStress;
  real: T;
  mocks: UIStateMocks | undefined;
  result: T;
}

/**
 * Returns `real` untouched, or the overridden values while a state is forced from the overlay.
 *
 * @example
 * const { loading, error, data } = useUIState('UserList', { loading, error, data: users });
 */
export function useUIState<T extends UIStateValues>(
  id: string,
  real: T,
  options?: UIStateOptions<T['data']>,
): T {
  const override = useUIOverride(id, options?.label, options?.states);
  const stress = useModifiers().dataStress;
  const shape = useRef<unknown>(undefined);
  const fallbackError = useRef<Error | null>(null);
  const cache = useRef<Cache<T> | null>(null);

  // Remember the last real data so `empty` can match its shape while data is still undefined.
  if (real.data !== undefined && real.data !== null) shape.current = real.data;
  // A forced component state wins over global data stress. Stress only rewrites loaded data.
  if (override === null && (stress === 'off' || real.data == null)) return real;

  // Stable forced values keep effects that depend on `data` or `error` from re-running every render.
  const mocks = options?.mocks;
  const activeStress = override === null ? stress : 'off';
  const prev = cache.current;
  if (
    prev &&
    prev.state === override &&
    prev.stress === activeStress &&
    shallowEqual(prev.real, real) &&
    shallowEqual(prev.mocks, mocks)
  ) {
    return prev.result;
  }

  fallbackError.current ??= forcedError(id);
  const effectiveMocks: UIStateMocks =
    mocks && 'error' in mocks
      ? mocks
      : { ...mocks, error: real.error ?? fallbackError.current };
  const forced =
    override === null ? real : applyState(real, override, effectiveMocks, shape.current);
  const result =
    activeStress === 'off'
      ? forced
      : { ...forced, data: stressData(forced.data, activeStress) };
  cache.current = { state: override, stress: activeStress, real, mocks, result };
  return result;
}
