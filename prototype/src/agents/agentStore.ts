import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { getConfig } from '../config/configStore';
import type { Effort, WorkspaceId } from '../config/schema';
import type { AgentNotification } from './notifications';

export interface Proposal {
  agentId: string;
  effort: Effort;
  keyword: string;
  accepted?: boolean;
}

export interface ChatMessage {
  id: string;
  from: 'user' | (string & {});
  text: string;
  at: number;
  proposal?: Proposal;
}

export interface LogEntry {
  at: number;
  agentId: string;
  workspaceId: WorkspaceId;
  text: string;
}

export interface WorkspacePopup {
  id: string;
  workspaceId: WorkspaceId;
  agentId: string;
  text: string;
  at: number;
}

interface AgentState {
  bubbles: Record<string, string>;
  effort: Record<string, Effort>;
  chats: Partial<Record<WorkspaceId, ChatMessage[]>>;
  drafts: Partial<Record<WorkspaceId, string>>;
  focusNonce: number;
  logs: LogEntry[];
  notifications: AgentNotification[];
  popups: WorkspacePopup[];
  setBubble(agentId: string, ws: WorkspaceId, text: string): void;
  /** Removes the agent's bubble, but only if it still shows `text` (a newer bubble stays). */
  clearBubble(agentId: string, text: string): void;
  setEffort(agentId: string, e: Effort): void;
  postChat(ws: WorkspaceId, from: string, text: string, proposal?: Proposal): string;
  acceptProposal(ws: WorkspaceId, messageId: string): void;
  setDraft(ws: WorkspaceId, text: string): void;
  requestMention(ws: WorkspaceId, agentId: string): void;
  log(entry: LogEntry): void;
  notify(n: AgentNotification): void;
  dismissNotification(id: string): void;
  pushPopup(p: WorkspacePopup): void;
  dismissPopup(id: string): void;
}

const LOG_CAP = 500;
/**
 * Only chats are saved, but the store changes on every keystroke, bubble and log line. This storage
 * skips writes that would not change what is saved, and never throws when browser storage is full
 * (the Wardrobe can fill it): chatting carries on, the newest messages just aren't saved.
 */
const lastWritten = new Map<string, string>();
const chatStorage: StateStorage = {
  getItem: (k) => localStorage.getItem(k),
  setItem(k, v) {
    if (lastWritten.get(k) === v) return;
    try {
      localStorage.setItem(k, v);
      lastWritten.set(k, v);
    } catch {
      /* storage full */
    }
  },
  removeItem(k) {
    lastWritten.delete(k);
    localStorage.removeItem(k);
  },
};

/** Saved chat history per Workspace: the newest messages only. */
export const CHAT_CAP = 200;
/** Popups waiting per Workspace: a closed Workspace shows only the newest few when opened. */
export const POPUP_CAP = 3;
let seq = 0;
export const nextId = (prefix: string) => `${prefix}${Date.now().toString(36)}${(seq++).toString(36)}`;

function agentMemory(ws: WorkspaceId, agentId: string): boolean {
  return getConfig().workspaces[ws]?.agents.find((a) => a.id === agentId)?.memory ?? true;
}

/** A Workspace whose agents all have memory off (Work) never reaches storage. */
function workspaceRemembers(ws: WorkspaceId): boolean {
  const agents = getConfig().workspaces[ws]?.agents ?? [];
  return agents.length === 0 || agents.some((a) => a.memory);
}

function initialAgentFields() {
  // No bubbles to start: an agent only speaks up when something notable happens.
  const bubbles: Record<string, string> = {};
  const effort: Record<string, Effort> = {};
  for (const ws of Object.values(getConfig().workspaces)) {
    for (const a of ws.agents) effort[a.id] = a.effort;
  }
  return { bubbles, effort };
}

export const useAgentStore = create<AgentState>()(
  persist(
    (set, get) => ({
      ...initialAgentFields(),
      chats: {},
      drafts: {},
      focusNonce: 0,
      logs: [],
      notifications: [],
      popups: [],

      setBubble(agentId, ws, text) {
        set({ bubbles: { ...get().bubbles, [agentId]: text } });
        get().log({ at: Date.now(), agentId, workspaceId: ws, text });
      },
      clearBubble(agentId, text) {
        if (get().bubbles[agentId] !== text) return;
        const { [agentId]: _gone, ...rest } = get().bubbles;
        set({ bubbles: rest });
      },
      setEffort: (agentId, e) => set({ effort: { ...get().effort, [agentId]: e } }),
      postChat(ws, from, text, proposal) {
        const msg: ChatMessage = { id: nextId('m'), from, text, at: Date.now(), ...(proposal ? { proposal } : {}) };
        set({ chats: { ...get().chats, [ws]: [...(get().chats[ws] ?? []), msg].slice(-CHAT_CAP) } });
        if (from !== 'user') get().log({ at: msg.at, agentId: from, workspaceId: ws, text: `chat: ${text}` });
        return msg.id;
      },
      acceptProposal(ws, messageId) {
        const msgs = get().chats[ws] ?? [];
        const msg = msgs.find((m) => m.id === messageId);
        if (!msg?.proposal || msg.proposal.accepted) return;
        const p = msg.proposal;
        set({
          chats: {
            ...get().chats,
            [ws]: msgs.map((m) => (m.id === messageId ? { ...m, proposal: { ...p, accepted: true } } : m)),
          },
        });
        get().setEffort(p.agentId, p.effort);
        const level = p.effort[0].toUpperCase() + p.effort.slice(1);
        get().postChat(ws, p.agentId, `Switching to ${level} effort for ${p.keyword} work.`);
      },
      setDraft: (ws, text) => set({ drafts: { ...get().drafts, [ws]: text } }),
      requestMention(ws, agentId) {
        const draft = get().drafts[ws] ?? '';
        const sep = draft === '' || draft.endsWith(' ') ? '' : ' ';
        set({ drafts: { ...get().drafts, [ws]: `${draft}${sep}@${agentId} ` }, focusNonce: get().focusNonce + 1 });
      },
      log(entry) {
        const text = agentMemory(entry.workspaceId, entry.agentId) ? entry.text : '[redacted]';
        set({ logs: [...get().logs, { ...entry, text }].slice(-LOG_CAP) });
      },
      notify: (n) => set({ notifications: [...get().notifications, n] }),
      dismissNotification: (id) => set({ notifications: get().notifications.filter((n) => n.id !== id) }),
      pushPopup(p) {
        const all = [...get().popups, p];
        const mine = all.filter((q) => q.workspaceId === p.workspaceId).slice(-POPUP_CAP);
        set({ popups: all.filter((q) => q.workspaceId !== p.workspaceId || mine.includes(q)) });
      },
      dismissPopup: (id) => set({ popups: get().popups.filter((p) => p.id !== id) }),
    }),
    {
      name: 'wos.agents',
      storage: createJSONStorage(() => chatStorage),
      partialize: (s) => ({
        chats: Object.fromEntries(
          Object.entries(s.chats).filter(([ws]) => workspaceRemembers(ws as WorkspaceId)),
        ) as AgentState['chats'],
      }),
    },
  ),
);
