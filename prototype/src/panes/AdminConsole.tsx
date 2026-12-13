import UsageRing from '../admin/UsageRing';
import { useAgentStore } from '../agents/agentStore';
import { useWorkspace } from '../config/configStore';
import { mockUsage } from '../mock/usage';
import { useShellStore } from '../shell/store';
import type { PaneProps } from '../workspace/registry';
import '../admin/admin.css';
import SampleTag from '../ui/SampleTag';

const usage = mockUsage();

/** Admin home (sketch 8): the admin agent front and centre, usage bottom left, files bottom right. */
export default function AdminConsole({ workspaceId }: PaneProps) {
  const agent = useWorkspace(workspaceId).agents[0];
  const bubble = useAgentStore((s) => (agent ? s.bubbles[agent.id] : undefined));
  const draft = useAgentStore((s) => s.drafts[workspaceId]) ?? '';
  const reply = useAgentStore((s) => s.chats[workspaceId]?.filter((m) => m.from !== 'user').at(-1));
  const { setDraft, postChat } = useAgentStore.getState();

  const openFiles = () => {
    const { tabs, setActiveTab, openTab } = useShellStore.getState();
    const existing = tabs[workspaceId]?.find((t) => t.kind === 'files');
    if (existing) setActiveTab(workspaceId, existing.id);
    else openTab(workspaceId, { kind: 'files', title: 'Files' });
  };

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    postChat(workspaceId, 'user', text);
    setDraft(workspaceId, '');
  };

  return (
    <div className="admin">
      <div className="admin__center">
        <div className="admin__head">
          <div className="admin__avatar" aria-hidden="true">
            {agent?.icon}
          </div>
          {bubble && <div className="admin__bubble">{bubble}</div>}
          <SampleTag />
        </div>
        <input
          className="admin__input"
          aria-label="Message admin"
          placeholder="Ask about agents, usage or sign-ins"
          value={draft}
          onChange={(e) => setDraft(workspaceId, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') send();
          }}
        />
        <section className="admin__reply" aria-label="Latest reply">
          <span className="admin__reply-icon" aria-hidden="true">
            {agent?.icon}
          </span>
          {reply ? <p>{reply.text}</p> : <p className="admin__hint">Replies show up here. Full logs live under ★.</p>}
        </section>
      </div>
      <div className="admin__usage">
        <UsageRing usage={usage} />
        <span className="admin__caption">Claude usage</span>
      </div>
      <button className="admin__files" aria-label="Files" onClick={openFiles}>
        <span aria-hidden="true">▤</span>
        <span className="admin__caption">Files</span>
      </button>
    </div>
  );
}
