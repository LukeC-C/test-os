import { useEffect } from 'react';
import { useConfig } from '../config/configStore';
import type { WorkspaceId } from '../config/schema';
import { lastPointer } from '../input/pointer';
import { isAccessible } from '../locks/locks';
import { useLockStore } from '../locks/lockStore';
import { useShellStore } from '../shell/store';
import { orbitPositions, pickSticky } from './geometry';
import './dial.css';

const RADIUS = 180;
const DEADZONE = 40;
/** How far past a sector's edge (px) the pointer must go before the highlight moves on. */
const STICKY = 24;

/**
 * The screen is split into invisible rays from the dial's centre (the middle of the viewport),
 * one per orb; the pointer's ray picks the orb, however far out it is. Near the centre cancels.
 * Sector edges are sticky so the highlight never runs ahead of the pointer.
 */
function hoverAt(x: number, y: number, order: WorkspaceId[]): number | 'center' {
  const current = useShellStore.getState().dialHover;
  const t = pickSticky(x - window.innerWidth / 2, y - window.innerHeight / 2, order.length, DEADZONE, current, STICKY);
  return t === 'center' || isAccessible(order[t], useLockStore.getState().locks, Date.now()) ? t : 'center';
}

export default function Dial() {
  const { system, workspaces } = useConfig();
  const order = system.workspaceOrder;
  const open = useShellStore((s) => s.open);
  const hover = useShellStore((s) => s.dialHover);
  const locks = useLockStore((s) => s.locks);
  useEffect(() => {
    // Hover from where the pointer already is, before it moves.
    useShellStore.getState().setDialHover(hoverAt(lastPointer.x, lastPointer.y, order));
    const onMove = (e: MouseEvent) => useShellStore.getState().setDialHover(hoverAt(e.clientX, e.clientY, order));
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
