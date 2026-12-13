import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { getConfig } from '../config/configStore';
import type { WorkspaceId } from '../config/schema';

/** Which Workspace each app belongs to; untagged (new installs) means Personal (spec §9.3). */
interface AppTagState {
  tags: Record<string, WorkspaceId>;
  setTag(appId: string, ws: WorkspaceId): void;
}

export const useAppTagStore = create<AppTagState>()(
  persist(
    (set, get) => ({
      tags: {},
      setTag: (appId, ws) => set({ tags: { ...get().tags, [appId]: ws } }),
    }),
    { name: 'wos.apps', storage: createJSONStorage(() => localStorage), partialize: (s) => ({ tags: s.tags }) },
  ),
);

/** The Workspace an app opens in: the person's own choice, then the config's default, then Personal. */
export const tagOf = (appId: string): WorkspaceId =>
  useAppTagStore.getState().tags[appId] ?? getConfig().system.defaultAppTags[appId] ?? 'personal';
