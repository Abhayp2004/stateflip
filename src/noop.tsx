/**
 * Zero-cost stand-in for `stateflip` with the same API. Alias `stateflip` to `stateflip/noop`
 * in production builds so no StateFlip code ships.
 */
import type { StateBoundaryProps } from './react/StateBoundary';
import type { StateFlipProviderProps } from './react/props';
import type { UIStateOptions, UIStateValues } from './core/types';

export function StateFlipProvider({ children }: StateFlipProviderProps) {
  return <>{children}</>;
}

export function useUIState<T extends UIStateValues>(
  _id: string,
  real: T,
  _options?: UIStateOptions<T['data']>,
): T {
  return real;
}

export function StateBoundary({ children }: StateBoundaryProps) {
  return <>{children}</>;
}

export type { StateBoundaryProps } from './react/StateBoundary';
export type { StateFlipProviderProps } from './react/props';
export type {
  AppLocale,
  CpuThrottle,
  DataStress,
  FontScale,
  Modifiers,
  NetworkAction,
  NetworkMode,
  NetworkOptions,
  NetworkRule,
  UIStateMocks,
  UIStateName,
  UIStateOptions,
  UIStateValues,
  ViewportPreset,
  ZoomLevel,
} from './core/types';
