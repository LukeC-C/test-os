import { getConfig } from '../config/configStore';
import type { AgentConfig, WorkspaceId } from '../config/schema';
import { nextId, useAgentStore, type ChatMessage } from './agentStore';
import { parseMentions } from './mentions';

export type ReplyGuard = (agentId: string, ws: WorkspaceId, text: string) => string | null;
const guards: ReplyGuard[] = [];

/** Lets later features veto a reply; the first guard that returns a string replaces it (no escalation). */
export function registerReplyGuard(fn: ReplyGuard): () => void {
  guards.push(fn);
  return () => {
    const i = guards.indexOf(fn);
    if (i >= 0) guards.splice(i, 1);
  };
}

type Hook = () => (() => void) | void;
const hooks: Hook[] = [];

/** Extra scripted behaviour (calendar facts, idea proposals, shopping finds) started with the runtime. */
export function registerRuntimeHook(h: Hook): void {
  if (!hooks.includes(h)) hooks.push(h);
}

const counters = new Map<string, number>();
/** Cycles through a list per key: first call returns item 0. */
export function nextOf<T>(key: string, list: T[]): T {
  const i = counters.get(key) ?? 0;
  counters.set(key, i + 1);
  return list[i % list.length];
}

export const BUBBLE_EVERY_MS = 15_000;
export const BUBBLE_SHOW_MS = 8_000;
export const ROUTINE_EVERY_MS = 20_000;

const pick = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function allAgents(): { ws: WorkspaceId; agent: AgentConfig }[] {
  return Object.values(getConfig().workspaces).flatMap((w) => w.agents.map((agent) => ({ ws: w.id, agent })));
}

/** What a mentioned agent answers to the user's message. */
function answer(ws: WorkspaceId, agent: AgentConfig, text: string) {
  const store = useAgentStore.getState();
  for (const g of guards) {
    const veto = g(agent.id, ws, text);
    if (veto !== null) return store.postChat(ws, agent.id, veto);
  }
  if (/\bhigh\b/i.test(text)) {
    store.setEffort(agent.id, 'high');
    return store.postChat(ws, agent.id, 'Switching to High effort.');
  }
  const kw = agent.escalateOn;
  if (kw && new RegExp(`\\b${escapeRe(kw)}\\b`, 'i').test(text) && store.effort[agent.id] !== (agent.escalatesTo ?? 'high')) {
    return store.postChat(ws, agent.id, `This is ${kw} work. Switch to High effort?`, {
      agentId: agent.id,
      effort: agent.escalatesTo ?? 'high',
      keyword: kw,
    });
  }
  return store.postChat(ws, agent.id, nextOf(`reply:${agent.id}`, agent.mock.replies));
}

function onUserMessage(ws: WorkspaceId, msg: ChatMessage, timers: Set<ReturnType<typeof setTimeout>>) {
  const t = setTimeout(() => {
    timers.delete(t);
    const agents = getConfig().workspaces[ws].agents;
    let targets = parseMentions(msg.text, agents.map((a) => a.id));
    if (targets.length === 0 && agents.length === 1) targets = [agents[0].id];
    for (const id of targets) {
      const agent = agents.find((a) => a.id === id);
      if (agent) answer(ws, agent, msg.text);
    }
  }, 900);
  timers.add(t);
}

/** Scripted agent behaviour for the prototype (spec §11: agents are mocked). Returns a stop function. */
export function startMockRuntime(): () => void {
  counters.clear(); // each run cycles every list from its first line
  const intervals: ReturnType<typeof setInterval>[] = [];
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const every = (ms: number, fn: () => void) => intervals.push(setInterval(fn, ms));

  // Agents stay silent unless something notable happens: now and then one surfaces an event as a
  // bubble, which clears after a few seconds. Routine work goes only to the Admin log stream.
  every(BUBBLE_EVERY_MS, () => {
    const { ws, agent } = pick(allAgents());
    const text = nextOf(`bubble:${agent.id}`, agent.mock.bubbles);
    useAgentStore.getState().setBubble(agent.id, ws, text);
    const t = setTimeout(() => {
      timers.delete(t);
      useAgentStore.getState().clearBubble(agent.id, text);
    }, BUBBLE_SHOW_MS);
    timers.add(t);
  });
  every(ROUTINE_EVERY_MS, () => {
    const withR = allAgents().filter((x) => x.agent.mock.routine?.length);
    if (!withR.length) return;
    const { ws, agent } = pick(withR);
    useAgentStore.getState().log({ at: Date.now(), agentId: agent.id, workspaceId: ws, text: nextOf(`routine:${agent.id}`, agent.mock.routine!) });
  });

  // Home notifications: first at 8 s, then every 40 s.
  const notify = () => {
    const withN = allAgents().filter((x) => x.agent.mock.notifications?.length);
    if (!withN.length) return;
    const { ws, agent } = pick(withN);
    useAgentStore.getState().notify({
      id: nextId('n'),
      workspaceId: ws,
      agentId: agent.id,
      text: nextOf(`notify:${agent.id}`, agent.mock.notifications!),
      at: Date.now(),
    });
  };
  const first = setTimeout(() => {
    notify();
    every(40_000, notify);
  }, 8000);
  timers.add(first);

  // Workspace popups (e.g. School email) every 50 s.
  every(50_000, () => {
    const withP = allAgents().filter((x) => x.agent.mock.popups?.length);
    if (!withP.length) return;
    const { ws, agent } = pick(withP);
    useAgentStore.getState().pushPopup({
      id: nextId('p'),
      workspaceId: ws,
      agentId: agent.id,
      text: nextOf(`popup:${agent.id}`, agent.mock.popups!),
      at: Date.now(),
    });
  });

  // Agents talk to each other in their chatbox every 60 s.
  every(60_000, () => {
    const multi = Object.values(getConfig().workspaces).filter((w) => w.agents.length >= 2);
    if (!multi.length) return;
    const w = pick(multi);
    const a = pick(w.agents);
    const b = pick(w.agents.filter((x) => x.id !== a.id));
    useAgentStore.getState().postChat(w.id, a.id, `@${b.id} ${nextOf(`reply:${a.id}`, a.mock.replies)}`);
  });

  // Replies to the user.
  const unsub = useAgentStore.subscribe((s, prev) => {
    for (const ws of Object.keys(s.chats) as WorkspaceId[]) {
      const now = s.chats[ws] ?? [];
      const before = prev.chats[ws] ?? [];
      if (now.length <= before.length) continue;
      for (const msg of now.slice(before.length)) if (msg.from === 'user') onUserMessage(ws, msg, timers);
    }
  });

  const stops = hooks.map((h) => h()).filter((f): f is () => void => typeof f === 'function');

  return () => {
    intervals.forEach(clearInterval);
    timers.forEach(clearTimeout);
    unsub();
    stops.forEach((f) => f());
  };
}
