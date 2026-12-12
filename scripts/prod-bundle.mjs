import { build } from 'esbuild';

/** Strings that only exist in overlay, modifier or persistence code. */
export const DEV_ONLY_MARKERS = [
  'stateflip-root',
  'attachShadow',
  'prefers-color-scheme',
  'Copy share link',
  'MutationObserver',
  'stateflip:v1',
  'uistate',
  'forced by StateFlip',
];

/**
 * Bundles a tiny app that imports `entry` the way a production consumer would
 * (NODE_ENV=production, minified, tree-shaken) and returns the output.
 */
export async function bundleForProduction(entry) {
  const result = await build({
    stdin: {
      contents: `
        import { StateFlipProvider, useUIState, StateBoundary } from ${JSON.stringify(entry)};
        export function App(props) {
          const s = useUIState('X', { loading: false, data: [] });
          return [StateFlipProvider, StateBoundary, s, props];
        }
      `,
      resolveDir: process.cwd(),
      loader: 'js',
    },
    bundle: true,
    write: false,
    minify: true,
    format: 'esm',
    platform: 'browser',
    jsx: 'automatic',
    external: ['react', 'react-dom', 'react/jsx-runtime'],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  });
  return result.outputFiles[0].text;
}

export function findMarkers(code) {
  return DEV_ONLY_MARKERS.filter((marker) => code.includes(marker));
}
