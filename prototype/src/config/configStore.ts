import { create } from 'zustand';
import { parseConfig, type AppConfig, type RawConfig, type WorkspaceConfig, type WorkspaceId } from './schema';
import { defaultRaw } from './defaults';

const initial = parseConfig(defaultRaw());
if (!initial.ok) throw new Error(`Default config is invalid: ${initial.error}`);

interface ConfigState {
  config: AppConfig;
  error: string | null;
  applyRaw(raw: RawConfig): void;
}

export const useConfigStore = create<ConfigState>((set) => ({
  config: initial.config,
  error: null,
  applyRaw(raw) {
    const r = parseConfig(raw);
    if (r.ok) set({ config: r.config, error: null });
    else set({ error: r.error }); // keep the last good config
  },
}));

export const useConfig = (): AppConfig => useConfigStore((s) => s.config);
export const useWorkspace = (id: WorkspaceId): WorkspaceConfig => useConfigStore((s) => s.config.workspaces[id]);
export const getConfig = (): AppConfig => useConfigStore.getState().config;
