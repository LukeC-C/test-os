import { useEffect, useState } from 'react';
import { useWorkspace } from '../config/configStore';
import { getHost } from '../host/useHost';
import { viewIdFor } from '../host/viewIds';
import WebPane from '../host/WebPane';
import { useWebStore, type PaneTabs } from '../host/webStore';
import { useShellStore } from '../shell/store';
import type { PaneProps, TabProps } from '../workspace/registry';
import './panes.css';

interface MockTab {
  id: number;
  title: string;
  url: string;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** A first title for a page opened from another page, until its own title arrives. */
function hostOf(url: string): string {
  try {
    return new URL(url).hostname || 'New tab';
  } catch {
    return 'New tab';
  }
}

/** Placeholder browser: most sites refuse iframes, so real web views arrive with Electron (spec §11). */
export function BrowserView({ label, url, strip }: { label?: string; url?: string; strip: boolean }) {
  const first = label ?? 'New tab';
  const [tabs, setTabs] = useState<MockTab[]>([{ id: 0, title: first, url: url ?? (label ? `https://${slug(label)}.example` : '') }]);
  const [active, setActive] = useState(0);
  const cur = tabs.find((t) => t.id === active) ?? tabs[0];
  const setUrl = (u: string) => setTabs(tabs.map((t) => (t.id === cur.id ? { ...t, url: u } : t)));
  return (
    <div className="browser">
      {strip && (
        <div className="browser__strip">
          {tabs.map((t) => (
            <button key={t.id} className="browser__tab" aria-pressed={t.id === active} onClick={() => setActive(t.id)}>
              {t.title}
            </button>
          ))}
          <button
            className="browser__tab"
            aria-label="New browser tab"
            onClick={() => {
              const id = Math.max(...tabs.map((t) => t.id)) + 1;
              setTabs([...tabs, { id, title: 'New tab', url: '' }]);
              setActive(id);
            }}
          >
            +
          </button>
        </div>
      )}
      <input className="browser__url" aria-label="Address" placeholder="Search or enter address" value={cur.url} onChange={(e) => setUrl(e.target.value)} />
      <div className="browser__body">
        <div className="browser__placeholder">
          <div className="browser__site">{cur.url || cur.title}</div>
          <div>Live web view arrives with the Electron shell (Phase 2)</div>
        </div>
      </div>
    </div>
  );
}

/** In the shell: the pane's own tabs, each a real web view, remembered across restarts. */
function PaneBrowser({ workspaceId, paneId, label, url, keepAwake }: PaneProps) {
  const key = viewIdFor(workspaceId, paneId);
  const stored = useWebStore((s) => s.paneTabs[key]);
  const titles = useWebStore((s) => s.titles);
  const first: PaneTabs = { tabs: [{ id: 't1', url: url ?? '', title: label ?? 'New tab' }], active: 't1' };
  const value: PaneTabs = stored ?? first;
  const active = value.tabs.find((t) => t.id === value.active) ?? value.tabs[0];
  const save = (v: PaneTabs) => useWebStore.getState().setPaneTabs(key, v);
  const titleOf = (id: string, fallback: string) => titles[viewIdFor(workspaceId, paneId, id)] || fallback;

  // Reads the store, not this render's `value`: it's also called from the event listener below.
  const add = (to = '') => {
    const cur = useWebStore.getState().paneTabs[key] ?? first;
    const n = Math.max(0, ...cur.tabs.map((t) => Number(t.id.slice(1)) || 0)) + 1;
    const id = `t${n}`;
    save({ tabs: [...cur.tabs, { id, url: to, title: to ? hostOf(to) : 'New tab' }], active: id });
  };
  // A page in any of this pane's tabs opening a new tab (target=_blank): it opens here, in front.
  useEffect(
    () =>
      getHost()?.views.onEvent((e) => {
        if (e.type === 'newTab' && e.from.startsWith(`${key}:`)) add(e.url);
      }),
    [key], // `add` reads the store, so the listener needn't change with each render
  );
  const close = (id: string) => {
    const viewId = viewIdFor(workspaceId, paneId, id);
    getHost()?.views.close(viewId);
    useWebStore.getState().forget(viewId);
    const i = value.tabs.findIndex((t) => t.id === id);
    const tabs = value.tabs.filter((t) => t.id !== id);
    save({ tabs, active: value.active === id ? tabs[Math.max(0, i - 1)].id : value.active });
  };

  return (
    <div className="browser">
      <div className="browser__strip">
        {value.tabs.map((t) => {
          const title = titleOf(t.id, t.title);
          return (
            <span key={t.id} className="browser__tabwrap">
              <button className="browser__tab" aria-pressed={t.id === active.id} onClick={() => save({ ...value, active: t.id })}>
                {title}
              </button>
              {value.tabs.length > 1 && (
                <button className="browser__close" aria-label={`Close ${title}`} onClick={() => close(t.id)}>
                  ×
                </button>
              )}
            </span>
          );
        })}
        <button className="browser__tab" aria-label="New browser tab" onClick={() => add()}>
          +
        </button>
      </div>
      <WebPane
        key={active.id}
        viewId={viewIdFor(workspaceId, paneId, active.id)}
        workspace={workspaceId}
        url={active.url}
        keepAwake={keepAwake ?? false}
        tabsIn="pane"
      />
    </div>
  );
}

export default function BrowserPane(props: PaneProps) {
  return getHost() ? <PaneBrowser {...props} /> : <BrowserView label={props.label} strip />;
}

export function BrowserTab({ workspaceId, tab }: TabProps) {
  const allowNewTabs = useWorkspace(workspaceId).allowNewTabs;
  const viewId = viewIdFor(workspaceId, 'tab', tab.id);
  // With new tabs allowed, a page's new-tab link becomes a Workspace browser tab (main only sends it then).
  useEffect(
    () =>
      getHost()?.views.onEvent((e) => {
        if (e.type === 'newTab' && e.from === viewId) {
          useShellStore.getState().openTab(workspaceId, { kind: 'browser', title: hostOf(e.url), params: { url: e.url } });
        }
      }),
    [viewId, workspaceId],
  );
  if (!getHost()) return <BrowserView key={tab.id} label={tab.title} url={tab.params?.url} strip={false} />;
  return (
    <div className="browser">
      <WebPane
        key={tab.id}
        viewId={viewId}
        workspace={workspaceId}
        url={tab.params?.url ?? ''}
        keepAwake={false}
        tabsIn={allowNewTabs ? 'workspace' : 'none'}
      />
    </div>
  );
}
