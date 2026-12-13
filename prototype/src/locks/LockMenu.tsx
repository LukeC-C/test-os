import { useEffect, useState } from 'react';
import { useConfig } from '../config/configStore';
import { useFreeze } from '../host/freeze';
import { useShellStore } from '../shell/store';
import { activeLocks, canStartLock, formatRemaining, remainingMs } from './locks';
import { useLockStore } from './lockStore';
import './locks.css';

/** Spec §6.3: presets plus custom time; shows time left during a lock; no way to end it early. */
export default function LockMenu() {
  const { system, workspaces } = useConfig();
  const view = useShellStore((s) => s.view);
  const locks = useLockStore((s) => s.locks);
  const [now, setNow] = useState(() => Date.now());
  const [custom, setCustom] = useState('');
  useFreeze(view.kind === 'workspace' && workspaces[view.id].lockType !== null);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') useShellStore.getState().setLockMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearInterval(t);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  if (view.kind !== 'workspace') return null;
  const ws = workspaces[view.id];
  if (!ws.lockType) return null;
  const type = ws.lockType;
  const title = `${type === 'in' ? 'Lock In' : 'Lock Out'} — ${ws.name}`;
  const active = activeLocks(locks, now).find((l) => l.workspaceId === ws.id);
  const close = () => useShellStore.getState().setLockMenuOpen(false);

  const start = (minutes: number) => {
    useLockStore.getState().start(ws.id, type, minutes);
    close();
    if (type === 'out') useShellStore.getState().closeWorkspace(ws.id);
  };

  const customMinutes = Number(custom);
  const customValid = Number.isInteger(customMinutes) && customMinutes >= 1 && customMinutes <= 600;

  return (
    <div className="lock-backdrop" onClick={close}>
      <div className="lock-menu" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <p className="lock-menu__desc">
          {type === 'in'
            ? 'Only this Workspace (and Admin) can be used until the timer ends.'
            : 'Sends you Home. This Workspace stays closed until the timer ends.'}
        </p>
        {active ? (
          <div className="lock-menu__active">
            <div className="lock-menu__remaining">{formatRemaining(remainingMs(active, now))} left</div>
            <p className="lock-menu__desc">Locks can't be ended early.</p>
          </div>
        ) : canStartLock(ws.id, type, locks, now) ? (
          <>
            <div className="lock-menu__presets">
              {system.lockPresetsMin.map((m) => (
                <button key={m} onClick={() => start(m)}>
                  {m} min
                </button>
              ))}
            </div>
            <form
              className="lock-menu__custom"
              onSubmit={(e) => {
                e.preventDefault();
                if (customValid) start(customMinutes);
              }}
            >
              <input
                type="number"
                min={1}
                max={600}
                step={1}
                placeholder="Custom"
                aria-label="Custom minutes"
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
              />
              <button type="submit" disabled={!customValid}>
                Start
              </button>
            </form>
          </>
        ) : (
          <p className="lock-menu__desc">Another lock is active.</p>
        )}
      </div>
    </div>
  );
}
