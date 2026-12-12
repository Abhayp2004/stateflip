// Verifies that a production build of an app using the published `dist` contains no overlay code.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { bundleForProduction, findMarkers } from './prod-bundle.mjs';

const entries = ['dist/index.js', 'dist/noop.js'];
let failed = false;

for (const entry of entries) {
  const file = resolve(entry);
  if (!existsSync(file)) {
    console.error(`✗ ${entry} not found. Run "npm run build" first.`);
    process.exit(1);
  }
  const code = await bundleForProduction(file);
  const markers = findMarkers(code);
  if (markers.length) {
    failed = true;
    console.error(`✗ ${entry}: production bundle still contains ${markers.join(', ')}`);
  } else {
    console.log(
      `✓ ${entry}: no overlay code in production (${code.length} bytes minified)`,
    );
  }
}

process.exit(failed ? 1 : 0);
