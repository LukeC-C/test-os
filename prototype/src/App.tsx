import './config/load';
import Shell from './shell/Shell';

export default function App() {
  return (
    <div data-testid="shell" className="shell">
      <Shell />
    </div>
  );
}
