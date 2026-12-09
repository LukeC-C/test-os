import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { mockTodos } from '../mock/school';

export interface TodoItem {
  id: string;
  classId: string;
  title: string;
  dueAt: number;
  aiAllowed: boolean;
}

function seed(now: number): TodoItem[] {
  return mockTodos.map(([classId, title, days], i) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    d.setHours(23, 59, 0, 0);
    return { id: `todo${i}`, classId, title, dueAt: d.getTime(), aiAllowed: true };
  });
}

interface TodoState {
  items: TodoItem[];
  toggleAi(id: string): void;
}

export const useTodoStore = create<TodoState>()(
  persist(
    (set, get) => ({
      items: seed(Date.now()),
      toggleAi: (id) => set({ items: get().items.map((i) => (i.id === id ? { ...i, aiAllowed: !i.aiAllowed } : i)) }),
    }),
    { name: 'wos.todos', storage: createJSONStorage(() => localStorage), partialize: (s) => ({ items: s.items }) },
  ),
);

/** Spec §9.1: agents won't do assignment work on an item whose AI flag is off. */
export function aiGuard(agentId: string, ws: string, text: string): string | null {
  if (ws !== 'school') return null;
  const lower = text.toLowerCase();
  const blocked = useTodoStore
    .getState()
    .items.find((i) => i.classId === agentId && !i.aiAllowed && lower.includes(i.title.toLowerCase()));
  return blocked ? `AI isn't allowed on ${blocked.title}. I'll keep tracking it, but I can't work on it.` : null;
}
