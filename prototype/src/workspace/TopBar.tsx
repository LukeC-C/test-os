import { useState } from 'react';
import type { WorkspaceId } from '../config/schema';
import { useConfig } from '../config/configStore';
import { formatShortcut } from '../input/labels';
import { getHost } from '../host/useHost';
import { viewIdFor } from '../host/viewIds';
import { useWebStore } from '../host/webStore';
import { productPages } from '../mock/productPages';
import { useShellStore, type Tab } from '../shell/store';
import { useProductsStore } from '../shopping/productsStore';
import ContextMenu from '../ui/ContextMenu';
import Tooltip from '../ui/Tooltip';

export default function TopBar({ workspaceId, onResetLayout }: { workspaceId: WorkspaceId; onResetLayout: () => void }) {
  const { system, workspaces } = useConfig();
  const ws = workspaces[workspaceId];
  const tabs = useShellStore((s) => s.tabs[workspaceId]) ?? [];
  const active = useShellStore((s) => s.activeTab[workspaceId]) ?? 'home';
  const { setActiveTab, openTab, closeTab, setLockMenuOpen } = useShellStore.getState();
  const [menu, setMenu] = useState<{ x: number; y: number; tab: Tab } | null>(null);
  const titles = useWebStore((s) => s.titles);
  // A browser tab shows its page's real title once the shell reports one.
  const titleOf = (t: Tab) => (t.kind === 'browser' && titles[viewIdFor(workspaceId, 'tab', t.id)]) || t.title;
  // Send to agent passes the real page (design §7.2), or the tab's own fields without the shell.
  const pageOf = (t: Tab) => {
    const id = viewIdFor(workspaceId, 'tab', t.id);
    const web = getHost() ? useWebStore.getState() : null;
    return { title: web?.titles[id] ?? t.title, url: web?.lastUrl[id] ?? t.params?.url };
  };
  const shopping = workspaceId === 'shopping';

  // Shopping's + opens the next mock product page that isn't already open, cycling once all are.
  const newTab = () => {
    if (!shopping) return openTab(workspaceId, { kind: 'browser', title: 'New tab' });
    const page = productPages.find((p) => !tabs.some((t) => t.params?.url === p.url)) ?? productPages[tabs.length % productPages.length];
    openTab(workspaceId, { kind: 'browser', title: page.title, params: { url: page.url } });
  };

  const openTerminal = () => {
    const existing = tabs.find((t) => t.kind === 'terminal');
    if (existing) setActiveTab(workspaceId, existing.id);
    else openTab(workspaceId, { kind: 'terminal', title: 'Terminal' });
  };

  return (
    <header className="topbar">
      <div className="topbar__tabs" role="tablist" aria-label={`${ws.name} tabs`}>
        <button
          role="tab"
          aria-selected={active === 'home'}
          aria-label="Home"
          className="topbar__tab topbar__tab--home"
          onClick={() => setActiveTab(workspaceId, 'home')}
        >
          ⌂
        </button>
        {workspaceId === 'admin' && (
          <button className="topbar__star" aria-label="Logs and terminal" onClick={openTerminal}>
            ★
          </button>
        )}
        {tabs.map((t) => (
          <span key={t.id} className="topbar__tabwrap" data-active={t.id === active}>
            <button
              role="tab"
              aria-selected={t.id === active}
              className="topbar__tab"
              data-tab-id={t.id}
              onClick={() => setActiveTab(workspaceId, t.id)}
              onContextMenu={(e) => {
                if (!shopping || t.kind !== 'browser') return;
                e.preventDefault();
                setMenu({ x: e.clientX, y: e.clientY, tab: t });
              }}
            >
              {titleOf(t)}
            </button>
            <button className="topbar__close" aria-label={`Close ${titleOf(t)}`} onClick={() => closeTab(workspaceId, t.id)}>
              ×
            </button>
          </span>
        ))}
        {ws.allowNewTabs && (
          <button
            className="topbar__new"
            aria-label="New tab"
            onClick={newTab}
          >
            +
          </button>
        )}
      </div>
      {menu && (
        <ContextMenu x={menu.x} y={menu.y} onClose={() => setMenu(null)}>
          <button
            role="menuitem"
            onClick={() => {
              useProductsStore.getState().sendToAgent(pageOf(menu.tab));
              setMenu(null);
            }}
          >
            Send to agent
          </button>
        </ContextMenu>
      )}
      <div className="topbar__title">{ws.name}</div>
      <div className="topbar__actions">
        <button className="topbar__action" onClick={onResetLayout}>
          Reset layout
        </button>
        {ws.lockType && (
          <Tooltip text={formatShortcut(['Ctrl', 'Super', 'L'], system.superKey)}>
            <button className="topbar__action" aria-label="Lock menu" onClick={() => setLockMenuOpen(true)}>
              {ws.lockType === 'in' ? 'Lock in' : 'Lock out'}
            </button>
          </Tooltip>
        )}
      </div>
    </header>
  );
}
