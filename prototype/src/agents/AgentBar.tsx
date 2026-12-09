import { useWorkspace } from '../config/configStore';
import type { PaneProps } from '../workspace/registry';
import { useAgentStore } from './agentStore';
import './agents.css';

const BADGE = { low: 'L', medium: 'M', high: 'H' } as const;

/** Agent icons with their ≤ 8-word speech bubbles; clicking one addresses it in the chatbox. */
export default function AgentBar({ workspaceId }: PaneProps) {
  const agents = useWorkspace(workspaceId).agents;
  const bubbles = useAgentStore((s) => s.bubbles);
  const effort = useAgentStore((s) => s.effort);
  const requestMention = useAgentStore((s) => s.requestMention);

  return (
    <div className="agent-bar">
      {agents.map((a) => {
        const e = effort[a.id] ?? a.effort;
        return (
          <div key={a.id} className="agent">
            <button className="agent__icon" aria-label={a.name} onClick={() => requestMention(workspaceId, a.id)}>
              <span aria-hidden="true">{a.icon}</span>
              <span className="agent__effort" data-effort={e} aria-hidden="true">
                {BADGE[e]}
              </span>
            </button>
            <div className="agent__meta">
              <div className="agent__name">{a.name}</div>
              <div className="agent__bubble" data-testid={`bubble-${a.id}`}>
                {bubbles[a.id] ?? a.mock.bubbles[0]}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
