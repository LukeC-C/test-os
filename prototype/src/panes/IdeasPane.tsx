import { useState } from 'react';
import { useConfig } from '../config/configStore';
import { STATUS_LABEL, nextStatus, statusColor } from '../ideas/ideas';
import { useIdeasStore } from '../ideas/ideasStore';
import type { PaneProps } from '../workspace/registry';
import './ideas.css';

/** Design ideas board (spec §9.4): status dots, agent proposals, standing permission. */
export default function IdeasPane(_: PaneProps) {
  const { ideas, proposals, agentStanding, add, remove, setStatus, approve, reject, setStanding } = useIdeasStore();
  const workspaces = useConfig().workspaces;
  const [draft, setDraft] = useState('');
  const agentName = (id: string) =>
    Object.values(workspaces).flatMap((w) => w.agents).find((a) => a.id === id)?.name ?? id;

  return (
    <div className="pane-body ideas">
      <h3 className="pane-title">Ideas</h3>
      <form
        className="ideas__add"
        onSubmit={(e) => {
          e.preventDefault();
          add(draft);
          setDraft('');
        }}
      >
        <input aria-label="New idea" placeholder="Add an idea…" value={draft} onChange={(e) => setDraft(e.target.value)} />
      </form>
      <ul className="ideas__list">
        {ideas.map((i) => (
          <li key={i.id} className="ideas__row" data-color={statusColor(i.status)} data-status={i.status}>
            <button
              className="ideas__dot"
              aria-label={`Status: ${STATUS_LABEL[i.status]}`}
              title={`${STATUS_LABEL[i.status]} (click to change)`}
              onClick={() => setStatus(i.id, nextStatus(i.status))}
            />
            <span className="ideas__text">{i.text}</span>
            {i.author !== 'user' && <span className="badge">{agentName(i.author)}</span>}
            <button className="ideas__remove" aria-label={`Remove ${i.text}`} onClick={() => remove(i.id)}>
              ×
            </button>
          </li>
        ))}
      </ul>
      {proposals.length > 0 && (
        <section className="ideas__proposals" aria-label="Proposals">
          <h4 className="ideas__heading">Proposals</h4>
          <ul className="ideas__list">
            {proposals.map((p) => (
              <li key={p.id} className="ideas__proposal">
                <span className="ideas__ask">
                  {agentName(p.agentId)} wants to {p.op}{' '}
                  <q>{p.op === 'add' ? p.text : (ideas.find((i) => i.id === p.ideaId)?.text ?? 'a removed idea')}</q>
                </span>
                <button onClick={() => approve(p.id)}>Approve</button>
                <button onClick={() => reject(p.id)}>Reject</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <button className="ideas__standing" aria-pressed={agentStanding} onClick={() => setStanding(!agentStanding)}>
        Let agents edit without asking
      </button>
    </div>
  );
}
