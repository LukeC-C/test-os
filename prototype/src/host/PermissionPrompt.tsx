import { useEffect, useRef, useState } from 'react';
import type { Permission, PermissionRequest } from './bridge';
import { useOverlayRegion } from './regions';
import { getHost } from './useHost';
import { useToastStore } from '../ui/toastStore';
import './host.css';

const WHAT: Record<Permission, string> = {
  media: 'your camera and microphone',
  'display-capture': 'your screen',
  notifications: 'notifications',
  geolocation: 'your location',
};

/**
 * A site asking for camera, mic, screen, notifications or location (design §7.2). One at a time, in the
 * overlay so it sits above the web views; the answer is remembered for that site in that Workspace.
 */
export default function PermissionPrompt() {
  const host = getHost();
  const [queue, setQueue] = useState<PermissionRequest[]>([]);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => host?.permissions.onRequest((r) => setQueue((q) => [...q, r])), [host]);
  // A remembered Block refuses silently, so say so once, with a way back to being asked.
  useEffect(
    () =>
      host?.permissions.onBlocked(({ workspace, origin, permission }) =>
        useToastStore.getState().push(`Blocked ${WHAT[permission]} for ${origin}`, {
          action: { label: 'Ask next time', run: () => host.permissions.forget(workspace, origin, permission) },
        }),
      ),
    [host],
  );
  const cur = queue[0];
  useOverlayRegion(box, cur !== undefined);
  if (!host || !cur) return null;

  const answer = (allow: boolean) => {
    host.permissions.answer(cur.id, allow);
    setQueue((q) => q.filter((r) => r.id !== cur.id));
  };
  return (
    <div ref={box} className="permission-prompt" role="dialog" aria-label="Site permission">
      <div className="permission-prompt__text">
        {cur.origin} wants to use {WHAT[cur.permission]}
      </div>
      <div className="permission-prompt__actions">
        <button className="permission-prompt__btn" onClick={() => answer(false)}>
          Block
        </button>
        <button className="permission-prompt__btn permission-prompt__btn--allow" onClick={() => answer(true)}>
          Allow
        </button>
      </div>
    </div>
  );
}
