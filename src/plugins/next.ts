/* eslint-disable @typescript-eslint/no-explicit-any */
type NextConfig = Record<string, any>;
type NextConfigInput =
  NextConfig | ((phase: string, context: any) => NextConfig | Promise<NextConfig>);

const DEV_PHASE = 'phase-development-server';

/**
 * Wraps your Next.js config. During `next build` and `next start` it aliases `stateflip`
 * to `stateflip/noop` (webpack and Turbopack); `next dev` is left untouched.
 *
 *   export default withStateFlip({ reactStrictMode: true });
 */
export function withStateFlip(userConfig: NextConfigInput = {}) {
  return async (phase: string, context?: any): Promise<NextConfig> => {
    const resolved: NextConfig =
      typeof userConfig === 'function' ? await userConfig(phase, context) : userConfig;
    if (phase === DEV_PHASE) return resolved;

    const userWebpack = resolved.webpack;
    return {
      ...resolved,
      turbopack: {
        ...resolved.turbopack,
        resolveAlias: {
          ...resolved.turbopack?.resolveAlias,
          stateflip: 'stateflip/noop',
        },
      },
      webpack(config: any, options: any) {
        config.resolve = config.resolve ?? {};
        config.resolve.alias = { ...config.resolve.alias, stateflip$: 'stateflip/noop' };
        return typeof userWebpack === 'function' ? userWebpack(config, options) : config;
      },
    };
  };
}

export default withStateFlip;
