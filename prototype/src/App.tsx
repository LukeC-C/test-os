import { useEffect } from 'react';
import './config/load';
import './workspace/panes';
import { startMockRuntime } from './agents/runtime';
import Shell from './shell/Shell';

export default function App() {
  useEffect(() => startMockRuntime(), []);
  return (
    <div data-testid="shell" className="shell">
      <Shell />
    </div>
  );
}
