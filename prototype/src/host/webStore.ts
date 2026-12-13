import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { ViewState } from './bridge';

export interface PaneTab { id: string; url: string; title: string }
export interface PaneTabs { tabs: PaneTab[]; active: string }

interface WebState {
  /** Where each view was last, by view id, so panes reopen there after a restart (design §7.2). */
  lastUrl: Record<string, string>;
  /** Each view's page title, by view id. */
  titles: Record<string, string>;
  /** A browser pane's own tabs, by `<ws>:<paneId>`. */
  paneTabs: Record<string, PaneTabs>;
  setLastUrl(id: string, url: string): void;
  setPaneTabs(key: string, value: PaneTabs): void;
  /** Records a view's state event. Blank pages aren't a place to come back to. */
  applyState(s: ViewState): void;
  /** Drops what's remembered for a view that's gone for good (a closed tab). */
  forget(id: string): void;
}

const isBlank = (url: string) => url === '' || url === 'about:blank';

export const useWebStore = create<WebState>()(
  persist(
    (set, get) => ({
      lastUrl: {},
      titles: {},
      paneTabs: {},
      setLastUrl: (id, url) => set({ lastUrl: { ...get().lastUrl, [id]: url } }),
      setPaneTabs: (key, value) => set({ paneTabs: { ...get().paneTabs, [key]: value } }),
      applyState(s) {
        const { lastUrl, titles } = get();
        const next: Partial<WebState> = {};
        if (!isBlank(s.url) && lastUrl[s.id] !== s.url) next.lastUrl = { ...lastUrl, [s.id]: s.url };
        if (s.title && !isBlank(s.url) && titles[s.id] !== s.title) next.titles = { ...titles, [s.id]: s.title };
        if (next.lastUrl || next.titles) set(next);
      },
      forget(id) {
        const { [id]: _u, ...lastUrl } = get().lastUrl;
        const { [id]: _t, ...titles } = get().titles;
        set({ lastUrl, titles });
      },
    }),
    {
      name: 'wos.web',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ lastUrl: s.lastUrl, titles: s.titles, paneTabs: s.paneTabs }),
    },
  ),
);
