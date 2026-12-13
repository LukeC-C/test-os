import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { WorkspaceId } from '../config/schema';
import { getHost } from '../host/useHost';
import { useWebStore } from '../host/webStore';
import { viewIdFor } from '../host/viewIds';
import { isAccessible } from '../locks/locks';
import { useLockStore } from '../locks/lockStore';

export type View = { kind: 'home' } | { kind: 'workspace'; id: WorkspaceId };
export type TabKind = 'noteEditor' | 'terminal' | 'files' | 'browser';
export interface Tab {
  id: string;
  kind: TabKind;
  title: string;
  params?: Record<string, string>;
}

interface ShellState {
  view: View;
  open: WorkspaceId[];
  lastUsed: WorkspaceId | null;
  tabs: Partial<Record<WorkspaceId, Tab[]>>;
  activeTab: Partial<Record<WorkspaceId, string>>;
  volume: number;
  musicVisible: boolean;
  dialOpen: boolean;
  dialHover: number | 'center';
  lockMenuOpen: boolean;
  launcherOpen: boolean;
  prereqPassed: WorkspaceId[];
  goHome(): void;
  openWorkspace(id: WorkspaceId): boolean;
  closeWorkspace(id: WorkspaceId): void;
  openTab(ws: WorkspaceId, tab: Omit<Tab, 'id'>): string;
  closeTab(ws: WorkspaceId, tabId: string): void;
  setActiveTab(ws: WorkspaceId, tabId: string): void;
  setVolume(v: number): void;
  /** The system's volume as the shell reports it (no echo back to the shell). */
  syncVolume(v: number): void;
  toggleMusic(): void;
  setDialOpen(b: boolean): void;
  setDialHover(h: number | 'center'): void;
  setLockMenuOpen(b: boolean): void;
  setLauncherOpen(b: boolean): void;
  markPrereqPassed(ws: WorkspaceId): void;
}

let tabSeq = 0;
const newTabId = () => `t${Date.now().toString(36)}${(tabSeq++).toString(36)}`;

export const useShellStore = create<ShellState>()(
  persist(
    (set, get) => ({
      view: { kind: 'home' },
      open: [],
      lastUsed: null,
      tabs: {},
      activeTab: {},
      volume: 50,
      musicVisible: false,
      dialOpen: false,
      dialHover: 'center',
      lockMenuOpen: false,
      launcherOpen: false,
      prereqPassed: [],

      goHome: () => set({ view: { kind: 'home' }, lockMenuOpen: false }),

      openWorkspace(id) {
        if (!isAccessible(id, useLockStore.getState().locks, Date.now())) return false;
        const { open } = get();
        set({
          open: open.includes(id) ? open : [...open, id],
          view: { kind: 'workspace', id },
          lastUsed: id,
          lockMenuOpen: false,
        });
        return true;
      },

      closeWorkspace(id) {
        getHost()?.views.close(`${id}:`); // no orphan pages on screen; the Workspace's session stays
        const s = get();
        const open = s.open.filter((w) => w !== id);
        set({
          open,
          prereqPassed: s.prereqPassed.filter((w) => w !== id),
          lastUsed: s.lastUsed === id ? (open.at(-1) ?? null) : s.lastUsed,
          ...(s.view.kind === 'workspace' && s.view.id === id ? { view: { kind: 'home' as const }, lockMenuOpen: false } : {}),
        });
      },

      openTab(ws, tab) {
        const id = newTabId();
        const s = get();
        set({
          tabs: { ...s.tabs, [ws]: [...(s.tabs[ws] ?? []), { ...tab, id }] },
          activeTab: { ...s.activeTab, [ws]: id },
        });
        return id;
      },

      closeTab(ws, tabId) {
        const viewId = viewIdFor(ws, 'tab', tabId);
        getHost()?.views.close(viewId);
        useWebStore.getState().forget(viewId);
        const s = get();
        set({
          tabs: { ...s.tabs, [ws]: (s.tabs[ws] ?? []).filter((t) => t.id !== tabId) },
          activeTab: { ...s.activeTab, [ws]: 'home' },
        });
      },

      setActiveTab: (ws, tabId) => set({ activeTab: { ...get().activeTab, [ws]: tabId } }),
      setVolume: (v) => {
        const volume = Math.max(0, Math.min(100, Math.round(v)));
        set({ volume });
        getHost()?.system.setVolume(volume);
      },
      syncVolume: (v) => set({ volume: Math.max(0, Math.min(100, Math.round(v))) }),
      toggleMusic: () => set({ musicVisible: !get().musicVisible }),
      setDialOpen: (b) => set({ dialOpen: b, ...(b ? {} : { dialHover: 'center' as const }) }),
      setDialHover: (h) => set({ dialHover: h }),
      setLockMenuOpen: (b) => set({ lockMenuOpen: b }),
      setLauncherOpen: (b) => set({ launcherOpen: b }),
      markPrereqPassed: (ws) => {
        const p = get().prereqPassed;
        if (!p.includes(ws)) set({ prereqPassed: [...p, ws] });
      },
    }),
    {
      name: 'wos.shell',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        open: s.open,
        lastUsed: s.lastUsed,
        tabs: s.tabs,
        activeTab: s.activeTab,
        volume: s.volume,
        prereqPassed: s.prereqPassed,
      }),
    },
  ),
);
