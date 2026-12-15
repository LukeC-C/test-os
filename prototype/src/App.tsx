import { useEffect } from 'react';
import { useConfigStore } from './config/configStore';
import { clearSeedsOnce, useDemo } from './config/demo';
import { useNativeLocks } from './host/locks';
import { getHost } from './host/useHost';
import { useWebStore } from './host/webStore';
import './config/load';
import './workspace/panes';
import { registerReplyGuard, startMockRuntime } from './agents/runtime';
import './agents/scripted';
import { aiGuard } from './school/todoStore';
import Shell from './shell/Shell';

registerReplyGuard(aiGuard);

export default function App() {
  const demo = useDemo();
  const uiScale = useConfigStore((s) => s.config.system.uiScale);
  // The shell zooms its UI and overlay to the configured scale (design §6.5).
  useEffect(() => getHost()?.system.setUiScale(uiScale), [uiScale]);
  const sleepAfterMin = useConfigStore((s) => s.config.system.sleepAfterMin);
  useEffect(() => getHost()?.system.setSleepAfterMin(sleepAfterMin), [sleepAfterMin]);
  // Services that refuse sign-in in panes open in the Workspace's Chrome (design §7.2).
  const chromeOnly = useConfigStore((s) => s.config.system.chromeOnly);
  useEffect(() => getHost()?.system.setChromeOnly(chromeOnly), [chromeOnly]);
  // Titles, last pages and sleep follow every view, also those whose pane isn't on screen.
  useEffect(() => getHost()?.views.onEvent((e) => e.type === 'state' && useWebStore.getState().applyState(e.state)), []);
  // Locks reach native apps: the shell hides the windows of locked Workspaces (design §6.8).
  useNativeLocks();
  // Demo on: the scripted agents run. Off (the shell): no fake agent output, and the sample seeds go once.
  useEffect(() => {
    if (demo) return startMockRuntime();
    clearSeedsOnce();
  }, [demo]);
  return (
    <div data-testid="shell" className="shell">
      <Shell />
    </div>
  );
}
