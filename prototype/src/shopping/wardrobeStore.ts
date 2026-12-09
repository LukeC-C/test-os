import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { nextId } from '../agents/agentStore';

export const STORAGE_FULL = 'Storage full. Remove some photos.';
export const unreadable = (names: string[]) => `Couldn't read ${names.join(', ')}. Try a JPEG or PNG.`;

// localStorage throws QuotaExceededError when full; record it instead of crashing the app.
let lastWriteFailed = false;
const guarded: StateStorage = {
  getItem: (k) => localStorage.getItem(k),
  setItem: (k, v) => {
    try {
      localStorage.setItem(k, v);
      lastWriteFailed = false;
    } catch {
      lastWriteFailed = true;
    }
  },
  removeItem: (k) => localStorage.removeItem(k),
};

export interface WardrobePhoto {
  id: string;
  dataUrl: string;
}

interface WardrobeState {
  photos: WardrobePhoto[];
  error: string | null;
  add(dataUrl: string): void;
  remove(id: string): void;
  setError(error: string): void;
}

export const useWardrobeStore = create<WardrobeState>()(
  persist(
    (set, get) => ({
      photos: [],
      error: null,
      add: (dataUrl) => {
        const before = get().photos;
        set({ photos: [...before, { id: nextId('photo'), dataUrl }], error: null });
        // A photo that couldn't be saved would vanish on reload, so don't keep it now either.
        if (lastWriteFailed) set({ photos: before, error: STORAGE_FULL });
      },
      remove: (id) => set({ photos: get().photos.filter((p) => p.id !== id), error: null }),
      setError: (error) => set({ error }),
    }),
    { name: 'wos.wardrobe', storage: createJSONStorage(() => guarded), partialize: (s) => ({ photos: s.photos }) },
  ),
);
