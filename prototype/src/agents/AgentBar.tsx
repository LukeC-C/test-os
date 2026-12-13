import { useWorkspace } from '../config/configStore';
import { useDemo } from '../config/demo';
import type { PaneProps } from '../workspace/registry';
import { useAgentStore } from './agentStore';
import { usePucks } from './usePucks';
import './agents.css';

const BADGE = { low: 'L', medium: 'M', high: 'H' } as const;

/**
 * Agents as air-hockey pucks: random spots in the pane, a slow drift, bounces off the edges and each
 * other; drag one to shove the rest or fling it. Agents stay quiet: a bubble shows only while the runtime
 * has a notable event for that agent. Clicking an icon (without dragging) addresses it in the chatbox.
 */
export default function AgentBar({ workspaceId }: PaneProps) {
  const agents = useWorkspace(workspaceId).agents;
  const bubbles = useAgentStore((s) => s.bubbles);
  const effort = useAgentStore((s) => s.effort);
  const requestMention = useAgentStore((s) => s.requestMention);
  const demo = useDemo();
  const { box, bind, onPointerDown, consumeDrag } = usePucks(demo ? agents.map((a) => a.id) : []);

  // Real agents arrive in step 4; until then the shell shows no mock agents.
  if (!demo) {
    return (
      <div className="agent-bar agent-bar--offline" ref={box}>
        <p className="agent-bar__offline">Agents are offline until step 4</p>
      </div>
    );
  }

  return (
    <div className="agent-bar" ref={box}>
      {agents.map((a) => {
        const e = effort[a.id] ?? a.effort;
        const bubble = bubbles[a.id];
        return (
          <div key={a.id} className="agent" ref={bind(a.id)}>
            {bubble && (
              <div className="agent__bubble" data-testid={`bubble-${a.id}`}>
                {bubble}
              </div>
            )}
            <button
              className="agent__icon"
              aria-label={a.name}
              onPointerDown={onPointerDown(a.id)}
              // A click from the keyboard (detail 0) always counts; a pointer click after a drag does not.
              onClick={(ev) => (ev.detail !== 0 && consumeDrag() ? undefined : requestMention(workspaceId, a.id))}
            >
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
