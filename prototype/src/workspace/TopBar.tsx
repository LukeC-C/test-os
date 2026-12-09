import type { WorkspaceId } from '../config/schema';
import { useConfig } from '../config/configStore';
import { formatShortcut } from '../input/labels';
import { useShellStore } from '../shell/store';
import Tooltip from '../ui/Tooltip';

export default function TopBar({ workspaceId, onResetLayout }: { workspaceId: WorkspaceId; onResetLayout: () => void }) {
  const { system, workspaces } = useConfig();
  const ws = workspaces[workspaceId];
  const tabs = useShellStore((s) => s.tabs[workspaceId]) ?? [];
  const active = useShellStore((s) => s.activeTab[workspaceId]) ?? 'home';
  const { setActiveTab, openTab, closeTab, setLockMenuOpen } = useShellStore.getState();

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
            >
              {t.title}
            </button>
            <button className="topbar__close" aria-label={`Close ${t.title}`} onClick={() => closeTab(workspaceId, t.id)}>
              ×
            </button>
          </span>
        ))}
        {ws.allowNewTabs && (
          <button
            className="topbar__new"
            aria-label="New tab"
            onClick={() => openTab(workspaceId, { kind: 'browser', title: 'New tab' })}
          >
            +
          </button>
        )}
      </div>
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
