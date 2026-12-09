import { create } from 'zustand';

export interface Toast {
  id: string;
  text: string;
}

interface ToastState {
  toasts: Toast[];
  push(text: string): void;
  dismiss(id: string): void;
}

let seq = 0;

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  push: (text) => set({ toasts: [...get().toasts, { id: `toast${seq++}`, text }] }),
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));
