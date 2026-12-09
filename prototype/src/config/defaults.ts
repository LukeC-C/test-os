import system from './system.json';
import type { RawConfig } from './schema';

const files = import.meta.glob('./workspaces/*.json', { eager: true, import: 'default' });

/** A fresh, mutable copy of the committed default config. */
export function defaultRaw(): RawConfig {
  return JSON.parse(JSON.stringify({ system, workspaces: Object.values(files) }));
}
