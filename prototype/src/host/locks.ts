// Locks on native apps (design §6.8): which apps and Chrome windows the shell hides while a lock runs.
import { useEffect, useRef, useState } from 'react';
import { workspaceIds, type WorkspaceId } from '../config/workspaceIds';
import { isAccessible, type Lock } from '../locks/locks';
import { useLockStore } from '../locks/lockStore';
import { tagOf as appTag, useAppTagStore } from '../personal/appTagStore';
import type { DesktopApp, LockedSet } from './bridge';
import { getHost } from './useHost';

/** The apps (by desktop id) and window classes of every Workspace the locks shut. */
export function lockedSet(apps: DesktopApp[], tagOf: (id: string) => WorkspaceId, locks: Lock[], now: number): LockedSet {
  const shut = (ws: WorkspaceId) => !isAccessible(ws, locks, now);
  const locked = apps.filter((a) => shut(tagOf(a.id)));
  const classes = [
    ...workspaceIds.filter(shut).map((ws) => `wos-chrome-${ws}`),
    ...locked.flatMap((a) => (a.wmClass ? [a.wmClass] : [])),
  ];
  return { desktop: locked.map((a) => a.id), wmClass: [...new Set(classes)] };
}

/**
 * Keeps the shell's lock on native windows in step with the locks: on start (a lock may already be running),
 * when a lock starts or ends, and when an app moves. The app list is asked for again whenever the locks
 * change, so apps installed since still get hidden.
 */
export function useNativeLocks(): void {
  const locks = useLockStore((s) => s.locks);
  const tags = useAppTagStore((s) => s.tags);
  const [apps, setApps] = useState<DesktopApp[] | null>(null);
  const sent = useRef<string | null>(null);

  useEffect(() => {
    let live = true;
    getHost()?.apps.list().then((a) => live && setApps(a)).catch(() => {});
    return () => {
      live = false;
    };
  }, [locks]);

  useEffect(() => {
    const host = getHost();
    if (!host || apps === null) return;
    const set = lockedSet(apps, appTag, locks, Date.now());
    const key = JSON.stringify(set);
    if (key === sent.current) return;
    sent.current = key;
    host.apps.setLocked(set);
  }, [apps, locks, tags]);
}
