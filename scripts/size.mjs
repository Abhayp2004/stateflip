// Prints minified + gzipped sizes of the built entries and fails if a budget is exceeded.
import { existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';

const budgets = [
  { file: 'dist/index.js', label: 'stateflip (dev, full overlay)', limit: 32 * 1024 },
  { file: 'dist/noop.js', label: 'stateflip/noop', limit: 512 },
];

let failed = false;
for (const { file, label, limit } of budgets) {
  if (!existsSync(file)) {
    console.error(`✗ ${file} not found. Run "npm run build" first.`);
    process.exit(1);
  }
  const result = await build({
    entryPoints: [file],
    bundle: true,
    format: 'esm',
    external: ['react', 'react-dom', 'react/jsx-runtime', 'axe-core'],
    define: { 'process.env.NODE_ENV': '"development"' },
    minify: true,
    write: false,
    logLevel: 'silent',
  });
  const gzip = gzipSync(result.outputFiles[0].contents).length;
  const ok = gzip <= limit;
  failed ||= !ok;
  console.log(
    `${ok ? '✓' : '✗'} ${label.padEnd(32)} ${(gzip / 1024).toFixed(2)} kB gzip (limit ${(limit / 1024).toFixed(2)} kB)`,
  );
}

process.exit(failed ? 1 : 0);
