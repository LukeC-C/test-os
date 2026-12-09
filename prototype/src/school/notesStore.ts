import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { classIds, mockAgentNotes, mockMaterials } from '../mock/school';

export interface UserNote {
  id: string;
  title: string;
  body: string;
}

export interface ClassNotes {
  agentNotes: string;
  userNotes: UserNote[];
  files: string[];
}

interface NotesState {
  byClass: Record<string, ClassNotes>;
  setAgentNotes(classId: string, text: string): void;
  addUserNote(classId: string): string;
  updateUserNote(classId: string, id: string, patch: Partial<Omit<UserNote, 'id'>>): void;
}

const seed = (): Record<string, ClassNotes> =>
  Object.fromEntries(
    classIds.map((id) => [id, { agentNotes: mockAgentNotes[id] ?? '', userNotes: [], files: mockMaterials[id] ?? [] }]),
  );

let seq = 0;

export const useNotesStore = create<NotesState>()(
  persist(
    (set, get) => {
      const patchClass = (classId: string, fn: (c: ClassNotes) => ClassNotes) => {
        const cur = get().byClass[classId] ?? { agentNotes: '', userNotes: [], files: [] };
        set({ byClass: { ...get().byClass, [classId]: fn(cur) } });
      };
      return {
        byClass: seed(),
        setAgentNotes: (classId, text) => patchClass(classId, (c) => ({ ...c, agentNotes: text })),
        addUserNote(classId) {
          const id = `note${Date.now().toString(36)}${(seq++).toString(36)}`;
          patchClass(classId, (c) => ({ ...c, userNotes: [...c.userNotes, { id, title: 'Untitled', body: '' }] }));
          return id;
        },
        updateUserNote: (classId, id, patch) =>
          patchClass(classId, (c) => ({ ...c, userNotes: c.userNotes.map((n) => (n.id === id ? { ...n, ...patch } : n)) })),
      };
    },
    { name: 'wos.notes', storage: createJSONStorage(() => localStorage), partialize: (s) => ({ byClass: s.byClass }) },
  ),
);
