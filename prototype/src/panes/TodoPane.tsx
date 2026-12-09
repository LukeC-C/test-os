import { useWorkspace } from '../config/configStore';
import { daysUntil, dueColor, sortByDue } from '../school/todo';
import { useTodoStore } from '../school/todoStore';
import type { PaneProps } from '../workspace/registry';
import './panes.css';

function dueLabel(dueAt: number, now: number): string {
  const d = daysUntil(dueAt, now);
  if (d < 0) return `${-d}d overdue`;
  if (d === 0) return 'today';
  if (d === 1) return 'tomorrow';
  return `in ${d}d`;
}

/** School Todo list: sorted by due date with colored markers and the per-item AI flag (spec §9.1). */
export default function TodoPane({ workspaceId }: PaneProps) {
  const items = useTodoStore((s) => s.items);
  const toggleAi = useTodoStore((s) => s.toggleAi);
  const agents = useWorkspace(workspaceId).agents;
  const now = Date.now();
  return (
    <div className="pane-body">
      <h3 className="pane-title">Todo</h3>
      <ul className="todo">
        {sortByDue(items).map((i) => (
          <li key={i.id} className="todo__row" data-color={dueColor(i.dueAt, now)} data-due={i.dueAt}>
            <span className="todo__marker" aria-hidden="true" />
            <span className="todo__main">
              <span className="todo__title">{i.title}</span>
              <span className="todo__meta">
                {agents.find((a) => a.id === i.classId)?.name ?? i.classId} · {dueLabel(i.dueAt, now)}
              </span>
            </span>
            <button
              className="todo__ai"
              aria-label={`AI allowed: ${i.title}`}
              aria-pressed={i.aiAllowed}
              title={i.aiAllowed ? 'AI allowed' : 'AI not allowed'}
              onClick={() => toggleAi(i.id)}
            >
              {i.aiAllowed ? 'AI' : 'no AI'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
