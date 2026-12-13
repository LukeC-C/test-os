import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useConfig } from '../config/configStore';
import { isAccessible } from '../locks/locks';
import { useLockStore } from '../locks/lockStore';
import { tagOf } from '../personal/appTagStore';
import { useShellStore } from '../shell/store';
import type { DesktopApp } from './bridge';
import { launcherItems, openWebApp, type LauncherItem } from './launcher';
import { getHost } from './useHost';
import './host.css';

const keyOf = (i: LauncherItem) => (i.kind === 'app' ? `app:${i.app.id}` : `web:${i.web.id}`);

/**
 * Alt+Space (design §6.8): type to find a native app or web app, Enter to open it. In the shell it draws in
 * a floating window of its own, over native apps too, which the shell shows and focuses while it's open.
 */
export default function Launcher() {
  const open = useShellStore((s) => s.launcherOpen);
  return open ? <LauncherBox /> : null;
}

function LauncherBox() {
  const host = getHost();
  const { webApps } = useConfig().system;
  const locks = useLockStore((s) => s.locks);
  const [apps, setApps] = useState<DesktopApp[]>([]);
  const [query, setQuery] = useState('');
  const [sel, setSel] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    host?.apps.list().then((a) => live && setApps(a)).catch(() => {});
    host?.overlay.setFocusable(true);
    input.current?.focus();
    return () => {
      live = false;
      host?.overlay.setFocusable(false);
    };
  }, [host]);

  const now = Date.now();
  const items = launcherItems(apps, webApps, tagOf, (ws) => !isAccessible(ws, locks, now), query);
  const cur = Math.min(sel, Math.max(0, items.length - 1));
  const close = () => useShellStore.getState().setLauncherOpen(false);
  const run = (i: LauncherItem | undefined) => {
    if (!i) return;
    close();
    if (i.kind === 'app') host?.apps.launch(i.app.id);
    else openWebApp(i.web);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
    else if (e.key === 'Enter') run(items[cur]);
    else if (e.key === 'ArrowDown') setSel(Math.min(cur + 1, items.length - 1));
    else if (e.key === 'ArrowUp') setSel(Math.max(cur - 1, 0));
    else return;
    e.preventDefault();
  };

  return (
    <div ref={box} className="launcher" role="dialog" aria-label="Launcher">
      <input
        ref={input}
        className="launcher__search"
        type="search"
        aria-label="Search apps"
        placeholder="Search apps"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setSel(0);
        }}
        onKeyDown={onKey}
      />
      <ul className="launcher__list" role="listbox" aria-label="Apps">
        {items.map((i, n) => (
          <li
            key={keyOf(i)}
            role="option"
            aria-selected={n === cur}
            className="launcher__item"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => run(i)}
          >
            {i.kind === 'app' ? i.app.name : i.web.name}
            <span className="launcher__kind">{i.kind === 'web' ? 'Web' : ''}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
