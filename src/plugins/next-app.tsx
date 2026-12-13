import { usePathname } from 'next/navigation';
import { StateFlipProvider as BaseProvider } from '../react/StateFlipProvider';
import type { StateFlipProviderProps } from '../react/props';

/** Next.js App Router provider. Reports clear when the pathname changes. */
export function StateFlipProvider(props: StateFlipProviderProps) {
  const pathname = usePathname();
  return <BaseProvider {...props} routeKey={props.routeKey ?? pathname ?? undefined} />;
}

export type { StateFlipProviderProps } from '../react/props';
export { useUIState } from '../react/useUIState';
export { StateBoundary } from '../react/StateBoundary';
