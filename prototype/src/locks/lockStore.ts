import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { WorkspaceId } from '../config/schema';
import { activeLocks, startLock, type Lock } from './locks';

interface LockState {
  locks: Lock[];
  start(ws: WorkspaceId, type: 'in' | 'out', minutes: number, now?: number): void;
  prune(now?: number): void;
}

export const useLockStore = create<LockState>()(
  persist(
    (set, get) => ({
      locks: [],
      start(ws, type, minutes, now = Date.now()) {
        set({ locks: startLock(get().locks, ws, type, minutes, now) });
      },
      prune(now = Date.now()) {
        const kept = activeLocks(get().locks, now);
        if (kept.length !== get().locks.length) set({ locks: kept });
      },
    }),
    {
      name: 'wos.locks',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ locks: s.locks }),
      onRehydrateStorage: () => (state) => state?.prune(Date.now()),
    },
  ),
);
