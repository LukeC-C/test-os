import { useState } from 'react';
import type { WorkspaceId } from '../config/schema';
import { useWorkspace } from '../config/configStore';
import OverlayPortal from '../host/OverlayPortal';
import SideDrawer from '../personal/SideDrawer';
import ReadingOverlay from '../shopping/ReadingOverlay';
import { useShellStore } from '../shell/store';
import LayoutRenderer, { layoutKeyPrefix } from './LayoutRenderer';
import PrereqGate from './PrereqGate';
import { tabRegistry } from './registry';
import TopBar from './TopBar';
import WorkspacePopups from './WorkspacePopups';
import './workspace.css';

export default function WorkspaceView({ id }: { id: WorkspaceId }) {
  const ws = useWorkspace(id);
  const tabs = useShellStore((s) => s.tabs[id]) ?? [];
  const activeId = useShellStore((s) => s.activeTab[id]) ?? 'home';
  const [resetNonce, setResetNonce] = useState(0);
  const tab = tabs.find((t) => t.id === activeId);

  const resetLayout = () => {
    const prefix = layoutKeyPrefix(id);
    Object.keys(localStorage)
      .filter((k) => k.startsWith(prefix))
      .forEach((k) => localStorage.removeItem(k));
    setResetNonce((n) => n + 1);
  };

  let content;
  if (!tab) {
    content = <LayoutRenderer key={resetNonce} workspaceId={id} layout={ws.layout} />;
  } else {
    const TabView = tabRegistry[tab.kind];
    content = TabView ? <TabView workspaceId={id} tab={tab} /> : <div className="pane-placeholder">{tab.kind}</div>;
  }

  return (
    <main className="workspace" data-testid={`workspace-${id}`}>
      <TopBar workspaceId={id} onResetLayout={resetLayout} />
      <div className="workspace__body">
        <PrereqGate workspaceId={id}>
          {content}
          {ws.drawer && !tab && <SideDrawer />}
        </PrereqGate>
        {id === 'shopping' && <ReadingOverlay />}
      </div>
      <OverlayPortal>
        <WorkspacePopups workspaceId={id} />
      </OverlayPortal>
    </main>
  );
}
