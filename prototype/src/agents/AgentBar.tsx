import type { CSSProperties } from 'react';
import { useWorkspace } from '../config/configStore';
import type { PaneProps } from '../workspace/registry';
import { useAgentStore } from './agentStore';
import { agentSpots } from './scatter';
import './agents.css';

const BADGE = { low: 'L', medium: 'M', high: 'H' } as const;

/**
 * Agent icons scattered loosely across the pane, each drifting on its own float.
 * Agents stay quiet: a bubble shows only while the runtime has a notable event
 * for that agent. Clicking an icon addresses the agent in the chatbox.
 */
export default function AgentBar({ workspaceId }: PaneProps) {
  const agents = useWorkspace(workspaceId).agents;
  const bubbles = useAgentStore((s) => s.bubbles);
  const effort = useAgentStore((s) => s.effort);
  const requestMention = useAgentStore((s) => s.requestMention);
  const spots = agentSpots(
    agents.map((a) => a.id),
    workspaceId,
  );

  return (
    <div className="agent-bar">
      {agents.map((a, i) => {
        const e = effort[a.id] ?? a.effort;
        const { x, y, floatDelay, floatDuration } = spots[i];
        const bubble = bubbles[a.id];
        const style = {
          left: `${x}%`,
          top: `${y}%`,
          animationDelay: `${floatDelay}s`,
          animationDuration: `${floatDuration}s`,
        } satisfies CSSProperties;
        return (
          <div key={a.id} className="agent" style={style}>
            {bubble && (
              <div className="agent__bubble" data-side={x < 25 ? 'start' : x > 75 ? 'end' : 'mid'} data-testid={`bubble-${a.id}`}>
                {bubble}
              </div>
            )}
            <button className="agent__icon" aria-label={a.name} onClick={() => requestMention(workspaceId, a.id)}>
              <span aria-hidden="true">{a.icon}</span>
              <span className="agent__effort" data-effort={e} aria-hidden="true">
                {BADGE[e]}
              </span>
            </button>
            <div className="agent__name">{a.name}</div>
          </div>
        );
      })}
    </div>
  );
}
