import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** Mock sign-in state: every service is signed in unless listed here. */
interface AuthState {
  signedOut: string[];
  signIn(svc: string): void;
  signOut(svc: string): void;
  isSignedIn(svc: string): boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      signedOut: [],
      signIn: (svc) => set({ signedOut: get().signedOut.filter((s) => s !== svc) }),
      signOut: (svc) => {
        if (!get().signedOut.includes(svc)) set({ signedOut: [...get().signedOut, svc] });
      },
      isSignedIn: (svc) => !get().signedOut.includes(svc),
    }),
    {
      name: 'wos.auth',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ signedOut: s.signedOut }),
    },
  ),
);
