// Bundles the main process, the preload and (once it exists) the keys daemon into dist/.
import { build } from 'esbuild';
import { existsSync } from 'node:fs';

const common = {
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  external: ['electron'],
  sourcemap: 'inline',
  logLevel: 'warning',
};

const entries = [
  ['src/main.ts', 'dist/main.js'],
  ['src/preload.ts', 'dist/preload.js'],
  ['src/keysd/keysd.ts', 'dist/keysd.js'],
].filter(([entry]) => existsSync(entry));

await Promise.all(entries.map(([entry, outfile]) => build({ ...common, entryPoints: [entry], outfile })));
console.log(`built ${entries.map(([, o]) => o).join(', ')}`);
