import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    noop: 'src/noop.tsx',
  },
  format: ['esm', 'cjs'],
  dts: { compilerOptions: { ignoreDeprecations: '6.0' } },
  clean: true,
  sourcemap: true,
  // Rollup's extra tree-shake pass strips the "use client" banner; esbuild's own shaking is enough.
  treeshake: false,
  splitting: false,
  target: 'es2020',
  external: ['react', 'react-dom', 'react/jsx-runtime'],
  banner: { js: '"use client";' },
});
