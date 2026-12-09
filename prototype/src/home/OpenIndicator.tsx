import { useConfig } from '../config/configStore';
import { useShellStore } from '../shell/store';

export default function OpenIndicator() {
  const open = useShellStore((s) => s.open);
  const lastUsed = useShellStore((s) => s.lastUsed);
  const openWorkspace = useShellStore((s) => s.openWorkspace);
  const { workspaces } = useConfig();
  if (open.length === 0) return null;
  return (
    <nav className="open-indicator" aria-label="Open workspaces">
      {open.map((id) => (
        <button
          key={id}
          className="open-indicator__mark"
          aria-label={workspaces[id].name}
          data-active={String(id === lastUsed)}
          onClick={() => openWorkspace(id)}
        >
          {workspaces[id].icon}
        </button>
      ))}
    </nav>
  );
}
