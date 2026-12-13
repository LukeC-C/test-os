import { useWorkspace } from '../config/configStore';
import { useDemo } from '../config/demo';
import { classIds } from '../mock/school';
import { useShellStore } from '../shell/store';
import type { PaneProps } from '../workspace/registry';
import './panes.css';

/** One entry per class; opens that class's notes in a tab (spec §9.1). */
export default function NotesPane({ workspaceId }: PaneProps) {
  const agents = useWorkspace(workspaceId).agents;
  const demo = useDemo();
  const open = (classId: string, title: string) => {
    const shell = useShellStore.getState();
    const existing = (shell.tabs[workspaceId] ?? []).find((t) => t.kind === 'noteEditor' && t.params?.classId === classId);
    if (existing) shell.setActiveTab(workspaceId, existing.id);
    else shell.openTab(workspaceId, { kind: 'noteEditor', title, params: { classId } });
  };
  return (
    <div className="pane-body">
      <h3 className="pane-title">Notes</h3>
      {!demo && <p className="pane-empty">Classes appear once agents are live (step 4)</p>}
      <div className="notes-list">
        {(demo ? classIds : []).map((id) => {
          const name = agents.find((a) => a.id === id)?.name ?? id;
          return (
            <button key={id} className="notes-list__item" onClick={() => open(id, name)}>
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
