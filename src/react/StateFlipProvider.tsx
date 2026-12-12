import { ActiveProvider } from './ActiveProvider';
import type { StateFlipProviderProps } from './props';

/**
 * Wrap your app once. In production, or with `enabled={false}`, this renders only children.
 */
export function StateFlipProvider(props: StateFlipProviderProps) {
  // The overlay must only be referenced inside this branch: bundlers constant-fold the
  // condition and drop everything in it from production builds.
  if (process.env.NODE_ENV !== 'production' && props.enabled !== false) {
    return <ActiveProvider {...props} />;
  }
  return <>{props.children}</>;
}
