import { useLayoutEffect } from 'react';
import { create } from 'zustand';
import { getHost } from './useHost';

// Modal states (menus, dialogs, blurs) sit in shell HTML, which web views draw above. While any is up
// the views are frozen: each is swapped for a snapshot in its slot (design §7.5).
interface FreezeState {
  frozen: boolean;
  blur: boolean;
  /** Snapshots by view id, kept only while frozen. */
  snapshots: Record<string, string>;
  setSnapshot(id: string, dataUrl: string): void;
}

export const useFreezeStore = create<FreezeState>()((set, get) => ({
  frozen: false,
  blur: false,
  snapshots: {},
  setSnapshot(id, dataUrl) {
    if (get().frozen) set({ snapshots: { ...get().snapshots, [id]: dataUrl } });
  },
}));

let holders = 0;
let blurHolders = 0;

function apply(): void {
  const frozen = holders > 0;
  const blur = blurHolders > 0;
  if (frozen !== useFreezeStore.getState().frozen) getHost()?.views.freeze(frozen);
  useFreezeStore.setState({ frozen, blur, ...(frozen ? {} : { snapshots: {} }) });
}

/** Freezes the web views while `active`. Counted, so overlapping modal states thaw only when all end. */
export function useFreeze(active: boolean, blur = false): void {
  useLayoutEffect(() => {
    if (!active) return;
    holders++;
    if (blur) blurHolders++;
    apply();
    return () => {
      holders--;
      if (blur) blurHolders--;
      apply();
    };
  }, [active, blur]);
}
