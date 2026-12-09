import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { library } from '../mock/library';
import { cycleShuffle, type ShuffleMode } from './shuffle';

interface MusicState {
  currentId: string;
  trackIndex: number;
  playing: boolean;
  shuffle: ShuffleMode;
  playCounts: Record<string, number>;
  select(id: string): void;
  playPause(): void;
  next(): void;
  prev(): void;
  cycle(dir: 1 | -1): void;
}

const trackCount = (id: string) => library.find((l) => l.id === id)?.tracks.length ?? 1;

/** Mock playback state; "most used" is counted locally (spec §6.5). */
export const useMusicStore = create<MusicState>()(
  persist(
    (set, get) => ({
      currentId: library[0].id,
      trackIndex: 0,
      playing: false,
      shuffle: 'off',
      playCounts: {},
      select: (id) =>
        set({
          currentId: id,
          trackIndex: 0,
          playing: true,
          playCounts: { ...get().playCounts, [id]: (get().playCounts[id] ?? 0) + 1 },
        }),
      playPause: () => set({ playing: !get().playing }),
      next: () => set({ trackIndex: (get().trackIndex + 1) % trackCount(get().currentId) }),
      prev: () => {
        const n = trackCount(get().currentId);
        set({ trackIndex: (get().trackIndex - 1 + n) % n });
      },
      cycle: (dir) => set({ shuffle: cycleShuffle(get().shuffle, dir) }),
    }),
    {
      name: 'wos.music',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ currentId: s.currentId, trackIndex: s.trackIndex, shuffle: s.shuffle, playCounts: s.playCounts }),
    },
  ),
);
