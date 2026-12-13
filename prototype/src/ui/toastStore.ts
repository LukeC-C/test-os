import { create } from 'zustand';

export interface ToastAction {
  label: string;
  run(): void;
}

export interface Toast {
  id: string;
  text: string;
  action?: ToastAction;
}

interface ToastState {
  toasts: Toast[];
  push(text: string, opts?: { action?: ToastAction }): void;
  dismiss(id: string): void;
}

let seq = 0;

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  push: (text, opts) => set({ toasts: [...get().toasts, { id: `toast${seq++}`, text, ...(opts?.action ? { action: opts.action } : {}) }] }),
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));
