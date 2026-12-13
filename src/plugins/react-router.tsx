import { useLocation } from 'react-router';
import { StateFlipProvider as BaseProvider } from '../react/StateFlipProvider';
import type { StateFlipProviderProps } from '../react/props';

/** Place inside your router. Reports clear when the location changes. */
export function StateFlipProvider(props: StateFlipProviderProps) {
  const { pathname } = useLocation();
  return <BaseProvider {...props} routeKey={props.routeKey ?? pathname} />;
}

export type { StateFlipProviderProps } from '../react/props';
export { useUIState } from '../react/useUIState';
export { StateBoundary } from '../react/StateBoundary';
