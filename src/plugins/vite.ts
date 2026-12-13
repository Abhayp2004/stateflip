/** Structural subset of Vite's Plugin type, so this file needs no `vite` import. */
export interface StateFlipVitePlugin {
  name: string;
  enforce: 'pre';
  config(
    config: unknown,
    env: { command: string; mode: string },
  ): { resolve: { alias: { find: RegExp; replacement: string }[] } } | undefined;
}

export interface StateFlipViteOptions {
  /** Force stripping on or off. Default: strip in `vite build` with mode "production". */
  strip?: boolean;
}

/**
 * Aliases `stateflip` to `stateflip/noop` in production builds, so no StateFlip code
 * (overlay, axe loader, scenarios) can reach your bundle even if a provider is left in.
 */
export function stateflip(options: StateFlipViteOptions = {}): StateFlipVitePlugin {
  return {
    name: 'stateflip',
    enforce: 'pre',
    config(_config, env) {
      const strip =
        options.strip ?? (env.command === 'build' && env.mode === 'production');
      if (!strip) return undefined;
      return {
        resolve: { alias: [{ find: /^stateflip$/, replacement: 'stateflip/noop' }] },
      };
    },
  };
}

export default stateflip;
