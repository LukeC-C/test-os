import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { useConfig } from '../config/configStore';
import type { WorkspaceId } from '../config/schema';
import type { DesktopApp } from '../host/bridge';
import { openWebApp } from '../host/launcher';
import { getHost } from '../host/useHost';
import { mockApps, type AppItem } from '../mock/apps';
import { tagOf, useAppTagStore } from '../personal/appTagStore';
import { buildClusters, centerSet, type ClusterLayout, type PlacedIcon } from '../personal/clusters';
import { mulberry32 } from '../personal/rng';
import ContextMenu from '../ui/ContextMenu';
import { useToastStore } from '../ui/toastStore';
import './appfield.css';

const FALLBACK = { w: 1600, h: 900 };
const HANDLE = { w: 48, h: 96, bottom: 24 };

/** An icon on the field: a mock app in the browser prototype; an installed app or a web app in the shell. */
interface FieldApp extends AppItem {
  iconUrl?: string | null;
  open?(): void; // unset: the prototype's launch toast
  workspace?: WorkspaceId; // set for web apps: they keep the Workspace their config gives them
}

const letter = (name: string) => name.trim().charAt(0).toUpperCase() || '?';

/** Personal's app field: a fixed centre cluster plus new random groups each time it opens (spec §9.3). */
export default function AppField() {
  const { workspaces, system } = useConfig();
  useAppTagStore((s) => s.tags); // re-render when an app moves
  const host = getHost();
  const ref = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<ClusterLayout | null>(null);
  const [menu, setMenu] = useState<{ app: FieldApp; x: number; y: number } | null>(null);
  // In the shell: the installed apps, asked for once per mount. No games until real data (design §6.6).
  const [installed, setInstalled] = useState<DesktopApp[] | null>(host ? null : []);
  useEffect(() => {
    let live = true;
    host?.apps.list().then((a) => live && setInstalled(a)).catch(() => live && setInstalled([]));
    return () => {
      live = false;
    };
  }, [host]);

  const all: FieldApp[] = host
    ? [
        ...(installed ?? []).map((a): FieldApp => ({
          id: a.id, name: a.name, icon: letter(a.name), color: 'var(--surface-2)', source: 'app', iconUrl: a.icon,
          open: () => {
            useToastStore.getState().push(`Launching ${a.name}`);
            host.apps.launch(a.id);
          },
        })),
        ...system.webApps
          .filter((w) => !installed?.some((a) => a.id === w.id))
          .map((w): FieldApp => ({
            id: w.id, name: w.name, icon: letter(w.name), color: 'var(--surface-2)', source: 'app',
            open: () => openWebApp(w),
            workspace: w.workspace,
          })),
      ]
    : mockApps;
  const visible = all.filter((a) => (a.workspace ?? tagOf(a.id)) === 'personal');
  const ready = installed !== null;

  // Built once per mount (= each time the Home tab opens) and kept fixed while open; in the shell, once
  // the app list has arrived.
  useLayoutEffect(() => {
    if (!ready) return;
    const r = ref.current?.getBoundingClientRect();
    const bounds = r && r.width > 0 && r.height > 0 ? { w: r.width, h: r.height } : FALLBACK;
    const handle = { x: bounds.w - HANDLE.w, y: bounds.h - HANDLE.bottom - HANDLE.h, w: HANDLE.w, h: HANDLE.h };
    setLayout(buildClusters(visible, mulberry32(Date.now()), bounds, [handle]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const centerIds = new Set(centerSet(visible).map((a) => a.id));
  const launch = (a: FieldApp) =>
    a.open
      ? a.open()
      : useToastStore.getState().push(a.source === 'gamepass' ? `Launching ${a.name} in the Windows VM` : `Launching ${a.name}`);

  const icon = (p: PlacedIcon) => {
    const a = visible.find((x) => x.id === p.appId);
    if (!a) return null; // moved to another Workspace; its spot stays empty until the next shuffle
    return (
      <button
        key={a.id}
        className="appicon"
        data-app-id={a.id}
        data-center={String(centerIds.has(a.id))}
        aria-label={a.name}
        title={a.name}
        style={{ left: p.x - p.size / 2, top: p.y - p.size / 2, width: p.size, height: p.size, background: a.color, fontSize: p.size * 0.3 }}
        onClick={() => launch(a)}
        onContextMenu={(e: MouseEvent) => {
          e.preventDefault();
          if (!a.workspace) setMenu({ app: a, x: e.clientX, y: e.clientY });
        }}
      >
        {a.iconUrl ? <img className="appicon__img" src={a.iconUrl} alt="" draggable={false} /> : <span aria-hidden="true">{a.icon}</span>}
        {a.source !== 'app' && <span className="appicon__src" aria-hidden="true">{a.source === 'steam' ? 'S' : 'X'}</span>}
      </button>
    );
  };

  return (
    <div className="appfield" ref={ref}>
      {layout && (
        <>
          {layout.center.map(icon)}
          {layout.groups.flatMap((g) => g.icons.map(icon))}
        </>
      )}
      {menu && (
        <ContextMenu x={menu.x} y={menu.y} onClose={() => setMenu(null)}>
          <label>
            Move to workspace
            <select
              aria-label={`Move ${menu.app.name} to`}
              value="personal"
              onChange={(e) => {
                useAppTagStore.getState().setTag(menu.app.id, e.target.value as WorkspaceId);
                setMenu(null);
              }}
            >
              {system.workspaceOrder.map((id) => (
                <option key={id} value={id}>
                  {workspaces[id].name}
                </option>
              ))}
            </select>
          </label>
        </ContextMenu>
      )}
    </div>
  );
}
