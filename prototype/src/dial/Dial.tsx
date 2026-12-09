import { useEffect, useRef } from 'react';
import { useConfig } from '../config/configStore';
import { lastPointer } from '../input/pointer';
import { isAccessible } from '../locks/locks';
import { useLockStore } from '../locks/lockStore';
import { useShellStore } from '../shell/store';
import { orbitPositions, pickTarget } from './geometry';
import './dial.css';

const RADIUS = 180;
const DEADZONE = 24;

export default function Dial() {
  const { system, workspaces } = useConfig();
  const order = system.workspaceOrder;
  const open = useShellStore((s) => s.open);
  const hover = useShellStore((s) => s.dialHover);
  const locks = useLockStore((s) => s.locks);
  const origin = useRef({ x: lastPointer.x, y: lastPointer.y });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const t = pickTarget(e.clientX - origin.current.x, e.clientY - origin.current.y, order.length, DEADZONE);
      const ok = t === 'center' || isAccessible(order[t], useLockStore.getState().locks, Date.now());
      useShellStore.getState().setDialHover(ok ? t : 'center');
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, [order]);

  const positions = orbitPositions(order.length, RADIUS);
  const now = Date.now();
  const hovered = typeof hover === 'number' ? workspaces[order[hover]] : null;

  return (
    <div className="dial" role="menu" aria-label="Workspaces">
      <div className="dial__ring">
        <div className="dial__orb" data-ws="center" data-size="small" aria-hidden="true" />
        {order.map((id, i) => {
          const disabled = !isAccessible(id, locks, now);
          return (
            <div
              key={id}
              role="menuitem"
              aria-label={workspaces[id].name}
              aria-disabled={disabled}
              className="dial__orb"
              data-ws={id}
              data-size={hover === i ? 'large' : 'medium'}
              data-open={String(open.includes(id))}
              data-disabled={String(disabled)}
              style={{ transform: `translate(${positions[i].x}px, ${positions[i].y}px)` }}
            >
              <span className="dial__icon">{workspaces[id].icon}</span>
            </div>
          );
        })}
        <div className="dial__label">{hovered ? hovered.name : 'Release to cancel'}</div>
      </div>
    </div>
  );
}
