import { existsSync, mkdirSync, readFileSync, watch } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const FILE = 'local.json';

/** Where the owner's local.json lives: WOS_CONFIG_DIR, else ~/.config/workspace-os. */
export function configDir(): string {
  return process.env.WOS_CONFIG_DIR || join(homedir(), '.config', 'workspace-os');
}

/** Reads local.json. A missing file is not an error; bad JSON is, and keeps the last good config in the UI. */
export function readLocal(dir: string): { local: unknown; error: string | null } {
  let text: string;
  try {
    text = readFileSync(join(dir, FILE), 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return { local: null, error: null };
    return { local: null, error: `${FILE}: ${(e as Error).message}` };
  }
  try {
    return { local: JSON.parse(text), error: null };
  } catch (e) {
    return { local: null, error: `${FILE}: ${(e as Error).message}` };
  }
}

/**
 * Calls `cb` when local.json changes, at most once per 150 ms burst (editors write in several steps).
 * Watches the directory, so a file that is created, replaced or deleted later is still seen.
 */
export function watchLocal(dir: string, cb: () => void): () => void {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  let timer: ReturnType<typeof setTimeout> | null = null;
  const w = watch(dir, (_event, name) => {
    if (name && name !== FILE) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      cb();
    }, 150);
  });
  return () => {
    if (timer) clearTimeout(timer);
    w.close();
  };
}
