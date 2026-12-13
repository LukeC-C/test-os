import { useEffect } from 'react';
import { useConfigStore } from './config/configStore';
import { clearSeedsOnce, useDemo } from './config/demo';
import { getHost } from './host/useHost';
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
