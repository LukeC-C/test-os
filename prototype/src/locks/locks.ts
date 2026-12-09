import type { WorkspaceId } from '../config/schema';

export interface Lock {
  workspaceId: WorkspaceId;
  type: 'in' | 'out';
  endsAt: number;
}

export const activeLocks = (locks: Lock[], now: number): Lock[] => locks.filter((l) => l.endsAt > now);

/** Admin is always reachable; lock-out blocks its own Workspace; lock-in blocks every other one. */
export function isAccessible(ws: WorkspaceId, locks: Lock[], now: number): boolean {
  if (ws === 'admin') return true;
  return !activeLocks(locks, now).some((l) => (l.type === 'out' ? l.workspaceId === ws : l.workspaceId !== ws));
}

export function canStartLock(ws: WorkspaceId, lockType: 'in' | 'out' | null, locks: Lock[], now: number): boolean {
  if (lockType === null) return false;
  if (activeLocks(locks, now).some((l) => l.workspaceId === ws)) return false;
  return isAccessible(ws, locks, now);
}

export function startLock(locks: Lock[], ws: WorkspaceId, type: 'in' | 'out', minutes: number, now: number): Lock[] {
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 600) {
    throw new Error(`Lock duration must be a whole number of minutes from 1 to 600 (got ${minutes})`);
  }
  return [...activeLocks(locks, now), { workspaceId: ws, type, endsAt: now + minutes * 60_000 }];
}

export const remainingMs = (lock: Lock, now: number): number => Math.max(0, lock.endsAt - now);

export function formatRemaining(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
