// Prints minified + gzipped sizes of the built entries and fails if a budget is exceeded.
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';

const budgets = [
  { file: 'dist/index.js', label: 'stateflip (dev, full overlay)', limit: 20 * 1024 },
  { file: 'dist/noop.js', label: 'stateflip/noop', limit: 512 },
];

let failed = false;
for (const { file, label, limit } of budgets) {
  if (!existsSync(file)) {
    console.error(`✗ ${file} not found. Run "npm run build" first.`);
    process.exit(1);
  }
  const result = await build({
    stdin: {
      contents: readFileSync(file, 'utf8'),
      loader: 'js',
      resolveDir: process.cwd(),
    },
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
