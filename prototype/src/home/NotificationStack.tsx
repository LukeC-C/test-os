import { useRef, useState, type PointerEvent } from 'react';
import { useAgentStore } from '../agents/agentStore';
import { visibleNotifications, type AgentNotification } from '../agents/notifications';
import { useConfig } from '../config/configStore';
import { useLockStore } from '../locks/lockStore';
import { useShellStore } from '../shell/store';

const SWIPE_PX = 80;

function Item({ n }: { n: AgentNotification }) {
  const { workspaces } = useConfig();
  const agent = workspaces[n.workspaceId]?.agents.find((a) => a.id === n.agentId);
  const start = useRef<number | null>(null);
  const swiped = useRef(false);
  const [dx, setDx] = useState(0);
  const dismiss = () => useAgentStore.getState().dismissNotification(n.id);

  const onDown = (e: PointerEvent) => {
    start.current = e.clientX;
    swiped.current = false;
  };
  const onMove = (e: PointerEvent) => {
    if (start.current !== null) setDx(Math.max(0, e.clientX - start.current));
  };
  const onUp = (e: PointerEvent) => {
    if (start.current === null) return;
    const moved = e.clientX - start.current;
    start.current = null;
    setDx(0);
    if (moved > SWIPE_PX) {
      swiped.current = true;
      dismiss();
    }
  };

  return (
    <div className="notif" style={dx ? { transform: `translateX(${dx}px)`, opacity: 1 - dx / 240 } : undefined}>
      <button
        className="notif__body"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => {
          start.current = null;
          setDx(0);
        }}
        onClick={() => {
          if (swiped.current) return;
          useShellStore.getState().openWorkspace(n.workspaceId);
          dismiss();
        }}
      >
        <span className="notif__icon" aria-hidden="true">{agent?.icon ?? '•'}</span>
        <span>{n.text}</span>
      </button>
      <button className="notif__dismiss" aria-label="Dismiss" onClick={dismiss}>
        ×
      </button>
    </div>
  );
}

/** Home bottom-right stack: newest at the bottom, at most N shown, the rest as "+N more" (spec §6.1). */
export default function NotificationStack() {
  const all = useAgentStore((s) => s.notifications);
  const locks = useLockStore((s) => s.locks);
  const max = useConfig().system.notificationMax;
  const raised = useShellStore((s) => s.musicVisible);
  const { shown, hidden } = visibleNotifications(all, locks, Date.now(), max);
  if (shown.length === 0) return null;
  return (
    <div className="notif-stack" data-raised={String(raised)} aria-label="Notifications">
      {hidden > 0 && <div className="notif-stack__more">+{hidden} more</div>}
      {shown.map((n) => (
        <Item key={n.id} n={n} />
      ))}
    </div>
  );
}
