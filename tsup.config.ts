import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    noop: 'src/noop.tsx',
    vite: 'src/plugins/vite.ts',
    next: 'src/plugins/next.ts',
    'next-app': 'src/plugins/next-app.tsx',
    'react-router': 'src/plugins/react-router.tsx',
    storybook: 'src/plugins/storybook.tsx',
  },
  format: ['esm', 'cjs'],
  dts: { compilerOptions: { ignoreDeprecations: '6.0' } },
  clean: true,
  sourcemap: true,
  // Rollup's extra tree-shake pass strips the "use client" banner; esbuild's own shaking is enough.
  treeshake: false,
  // Shared chunks keep one StoreContext across entries (e.g. storybook and index).
  splitting: true,
  target: 'es2020',
  external: [
    'react',
    'react-dom',
    'react/jsx-runtime',
    'axe-core',
    'next/navigation',
    'react-router',
  ],
  banner: { js: '"use client";' },
});
