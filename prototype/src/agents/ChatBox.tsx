import { useEffect, useRef } from 'react';
import { useWorkspace } from '../config/configStore';
import type { PaneProps } from '../workspace/registry';
import { useAgentStore } from './agentStore';
import './agents.css';

/** The only place agents speak in full, to the user and to each other (spec §8.1). */
export default function ChatBox({ workspaceId }: PaneProps) {
  const agents = useWorkspace(workspaceId).agents;
  const messages = useAgentStore((s) => s.chats[workspaceId]) ?? [];
  const draft = useAgentStore((s) => s.drafts[workspaceId]) ?? '';
  const focusNonce = useAgentStore((s) => s.focusNonce);
  const { setDraft, postChat, acceptProposal } = useAgentStore.getState();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const seenNonce = useRef(focusNonce);

  useEffect(() => {
    if (focusNonce === seenNonce.current) return;
    seenNonce.current = focusNonce;
    const el = input.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, [focusNonce]);

  useEffect(() => {
    list.current?.scrollTo?.({ top: list.current.scrollHeight });
  }, [messages.length]);

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    postChat(workspaceId, 'user', text);
    setDraft(workspaceId, '');
  };

  return (
    <div className="chat">
      <div className="chat__list" ref={list}>
        {messages.length === 0 && <div className="chat__empty">No messages yet. @mention an agent or click its icon.</div>}
        {messages.map((m) => {
          const agent = agents.find((a) => a.id === m.from);
          const isUser = m.from === 'user';
          return (
            <div key={m.id} className="chat__msg" data-from={isUser ? 'user' : 'agent'}>
              <span className="chat__who">
                <span aria-hidden="true">{isUser ? '›' : (agent?.icon ?? '•')}</span> {isUser ? 'You' : (agent?.name ?? m.from)}
              </span>
              <span className="chat__text">{m.text}</span>
              {m.proposal && !m.proposal.accepted && (
                <button className="chat__accept" onClick={() => acceptProposal(workspaceId, m.id)}>
                  Accept
                </button>
              )}
            </div>
          );
        })}
      </div>
      <input
        ref={input}
        className="chat__input"
        aria-label="Message"
        placeholder="Message… (@ to address an agent)"
        value={draft}
        onChange={(e) => setDraft(workspaceId, e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            send();
          }
        }}
      />
    </div>
  );
}
