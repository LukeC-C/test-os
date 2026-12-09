import { useConfig } from '../config/configStore';
import { isAccessible } from '../locks/locks';
import { useLockStore } from '../locks/lockStore';
import { useShellStore } from '../shell/store';

export default function OpenIndicator() {
  const open = useShellStore((s) => s.open);
  const lastUsed = useShellStore((s) => s.lastUsed);
  const openWorkspace = useShellStore((s) => s.openWorkspace);
  const { workspaces } = useConfig();
  const locks = useLockStore((s) => s.locks);
  if (open.length === 0) return null;
  const now = Date.now();
  return (
    <nav className="open-indicator" aria-label="Open workspaces">
      {open.map((id) => {
        const disabled = !isAccessible(id, locks, now);
        return (
          <button
            key={id}
            className="open-indicator__mark"
            aria-label={workspaces[id].name}
            data-active={String(id === lastUsed)}
            data-disabled={String(disabled)}
            disabled={disabled}
            onClick={() => openWorkspace(id)}
          >
            {workspaces[id].icon}
          </button>
        );
      })}
    </nav>
  );
}
