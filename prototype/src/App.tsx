import { useEffect } from 'react';
import './config/load';
import './workspace/panes';
import { registerReplyGuard, startMockRuntime } from './agents/runtime';
import './agents/scripted';
import { aiGuard } from './school/todoStore';
import Shell from './shell/Shell';

registerReplyGuard(aiGuard);

export default function App() {
  useEffect(() => startMockRuntime(), []);
  return (
    <div data-testid="shell" className="shell">
      <Shell />
    </div>
  );
}
