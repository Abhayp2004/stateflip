// @vitest-environment node
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JS helper shared with scripts/check-prod-bundle.mjs
import { bundleForProduction, findMarkers } from '../scripts/prod-bundle.mjs';

const root = resolve(__dirname, '..');

describe('production bundle', () => {
  it('drops all overlay code from the main entry when NODE_ENV=production', async () => {
    const code: string = await bundleForProduction(resolve(root, 'src/index.ts'));
    expect(findMarkers(code)).toEqual([]);
    expect(code.length).toBeLessThan(5000);
  });

  it('noop entry is tiny', async () => {
    const code: string = await bundleForProduction(resolve(root, 'src/noop.tsx'));
    expect(findMarkers(code)).toEqual([]);
    expect(code.length).toBeLessThan(600);
  });

  it('keeps the overlay in development builds (sanity check for the markers)', async () => {
    const { build } = await import('esbuild');
    const out = await build({
      entryPoints: [resolve(root, 'src/index.ts')],
      bundle: true,
      write: false,
      format: 'esm',
      external: ['react', 'react-dom', 'react/jsx-runtime'],
      define: { 'process.env.NODE_ENV': '"development"' },
      logLevel: 'silent',
    });
    expect(findMarkers(out.outputFiles[0]!.text).length).toBeGreaterThan(4);
  });
});
