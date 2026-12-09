import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { useConfig } from '../config/configStore';
import type { WorkspaceId } from '../config/schema';
import { mockApps, type AppItem } from '../mock/apps';
import { useAppTagStore } from '../personal/appTagStore';
import { buildClusters, centerSet, type ClusterLayout, type PlacedIcon } from '../personal/clusters';
import { mulberry32 } from '../personal/rng';
import ContextMenu from '../ui/ContextMenu';
import { useToastStore } from '../ui/toastStore';
import './appfield.css';

const FALLBACK = { w: 1600, h: 900 };
const HANDLE = { w: 48, h: 96, bottom: 24 };

/** Personal's app field: a fixed centre cluster plus new random groups each time it opens (spec §9.3). */
export default function AppField() {
  const { workspaces, system } = useConfig();
  const tags = useAppTagStore((s) => s.tags);
  const ref = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<ClusterLayout | null>(null);
  const [menu, setMenu] = useState<{ app: AppItem; x: number; y: number } | null>(null);
  const visible = mockApps.filter((a) => (tags[a.id] ?? 'personal') === 'personal');

  // Built once per mount (= each time the Home tab opens) and kept fixed while open.
  useLayoutEffect(() => {
    const r = ref.current?.getBoundingClientRect();
    const bounds = r && r.width > 0 && r.height > 0 ? { w: r.width, h: r.height } : FALLBACK;
    const handle = { x: bounds.w - HANDLE.w, y: bounds.h - HANDLE.bottom - HANDLE.h, w: HANDLE.w, h: HANDLE.h };
    setLayout(buildClusters(visible, mulberry32(Date.now()), bounds, [handle]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const centerIds = new Set(centerSet(visible).map((a) => a.id));
  const launch = (a: AppItem) =>
    useToastStore.getState().push(a.source === 'gamepass' ? `Launching ${a.name} in the Windows VM` : `Launching ${a.name}`);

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
          setMenu({ app: a, x: e.clientX, y: e.clientY });
        }}
      >
        <span aria-hidden="true">{a.icon}</span>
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
