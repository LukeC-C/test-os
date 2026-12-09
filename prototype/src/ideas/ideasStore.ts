import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { nextId } from '../agents/agentStore';
import { normalize, type Idea, type IdeaStatus, type Proposal } from './ideas';

const seed: Idea[] = [
  { id: 'idea1', text: 'Dial orbs scale with use', status: 'completed', author: 'user' },
  { id: 'idea2', text: 'Per-workspace accent colour', status: 'in-progress', author: 'designer' },
  { id: 'idea3', text: 'Keyboard-only dial navigation', status: 'stuck', author: 'user' },
  { id: 'idea4', text: 'Music overlay mini mode', status: 'not-started', author: 'user' },
];

interface IdeasState {
  ideas: Idea[];
  proposals: Proposal[];
  agentStanding: boolean;
  /** Normalized texts the user rejected or removed: agents won't propose them again (the user can still add them). */
  declined: string[];
  add(text: string, author?: string): void;
  remove(id: string): void;
  setStatus(id: string, s: IdeaStatus): void;
  propose(p: Omit<Proposal, 'id'>): void;
  approve(id: string): void;
  reject(id: string): void;
  setStanding(b: boolean): void;
}

export const useIdeasStore = create<IdeasState>()(
  persist(
    (set, get) => {
      const decline = (text: string) => {
        const k = normalize(text);
        if (k && !get().declined.includes(k)) set({ declined: [...get().declined, k] });
      };
      const apply = (p: Omit<Proposal, 'id'>) => {
        if (p.op === 'add' && p.text) get().add(p.text, p.agentId);
        if (p.op === 'remove' && p.ideaId) get().remove(p.ideaId);
      };
      return {
        ideas: seed,
        proposals: [],
        agentStanding: false,
        declined: [],
        add: (text, author = 'user') => {
          const t = text.trim();
          if (!t) return;
          const declined = author === 'user' ? get().declined.filter((k) => k !== normalize(t)) : get().declined;
          set({ ideas: [...get().ideas, { id: nextId('idea'), text: t, status: 'not-started', author }], declined });
        },
        remove: (id) => {
          const gone = get().ideas.find((i) => i.id === id);
          set({ ideas: get().ideas.filter((i) => i.id !== id) });
          if (gone) decline(gone.text);
        },
        setStatus: (id, status) => set({ ideas: get().ideas.map((i) => (i.id === id ? { ...i, status } : i)) }),
        propose: (p) => {
          const { ideas, proposals, agentStanding } = get();
          if (p.op === 'add') {
            const key = normalize(p.text ?? '');
            if (!key || get().declined.includes(key)) return;
            const taken = [...ideas.map((i) => i.text), ...proposals.filter((q) => q.op === 'add').map((q) => q.text ?? '')];
            if (taken.some((t) => normalize(t) === key)) return;
          }
          if (agentStanding) return apply(p);
          set({ proposals: [...proposals, { ...p, id: nextId('prop') }] });
        },
        approve: (id) => {
          const p = get().proposals.find((q) => q.id === id);
          if (!p) return;
          set({ proposals: get().proposals.filter((q) => q.id !== id) });
          apply(p);
        },
        reject: (id) => {
          const p = get().proposals.find((q) => q.id === id);
          set({ proposals: get().proposals.filter((q) => q.id !== id) });
          if (p?.op === 'add' && p.text) decline(p.text);
        },
        setStanding: (agentStanding) => set({ agentStanding }),
      };
    },
    {
      name: 'wos.ideas',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ ideas: s.ideas, proposals: s.proposals, agentStanding: s.agentStanding, declined: s.declined }),
    },
  ),
);
