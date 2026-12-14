import { create } from 'zustand';
import { parseConfig, type AppConfig, type RawConfig, type WorkspaceConfig, type WorkspaceId } from './schema';
import { defaultRaw } from './defaults';

/** The last config that validated, so a reload while a file is broken still starts (spec §5.3). */
export const LAST_GOOD_KEY = 'wos.config.lastGood';

function readSaved(): string | null {
  try {
    return localStorage.getItem(LAST_GOOD_KEY);
  } catch {
    return null;
  }
}

/** The starting config: the committed files, or else the last good config, with the reason the files failed. */
export function bootConfig(raw: RawConfig, saved: string | null): { config: AppConfig; error: string | null } {
  const r = parseConfig(raw);
  if (r.ok) return { config: r.config, error: null };
  let fallback: ReturnType<typeof parseConfig> | null = null;
  try {
    fallback = saved ? parseConfig(JSON.parse(saved)) : null;
  } catch {
    fallback = null;
  }
  if (fallback?.ok) return { config: fallback.config, error: r.error };
  throw new Error(`Default config is invalid and no last good config is saved: ${r.error}`);
}

const boot = bootConfig(defaultRaw(), readSaved());

interface ConfigState {
  config: AppConfig;
  error: string | null;
  applyRaw(raw: RawConfig): void;
  /** A config problem found outside parsing (the shell could not read local.json): keep the config, show it. */
  reportError(error: string): void;
  /** Switches to the saved last good config and shows `error`; false if none is saved or it no longer validates. */
  restoreLastGood(error: string): boolean;
}

export const useConfigStore = create<ConfigState>((set) => ({
  config: boot.config,
  error: boot.error,
  applyRaw(raw) {
    const r = parseConfig(raw);
    if (!r.ok) return set({ error: r.error }); // keep the last good config
    set({ config: r.config, error: null });
    try {
      localStorage.setItem(LAST_GOOD_KEY, JSON.stringify(raw));
    } catch {
      /* storage full: the next boot just has no fallback */
    }
  },
  reportError(error) {
    set({ error });
  },
  restoreLastGood(error) {
    let r: ReturnType<typeof parseConfig> | null = null;
    try {
      const saved = readSaved();
      r = saved ? parseConfig(JSON.parse(saved)) : null;
    } catch {
      r = null;
    }
    if (!r?.ok) return false;
    set({ config: r.config, error });
    return true;
  },
}));

// An edit to a committed JSON file re-runs defaults.ts and load.ts, and load.ts applies it. Accepting the
// update here stops it re-creating this store and every store that imports it, which would wipe their state.
if (import.meta.hot) import.meta.hot.accept('./defaults', () => {});

export const useConfig = (): AppConfig => useConfigStore((s) => s.config);
export const useWorkspace = (id: WorkspaceId): WorkspaceConfig => useConfigStore((s) => s.config.workspaces[id]);
export const getConfig = (): AppConfig => useConfigStore.getState().config;
