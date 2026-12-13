import { getHost } from '../host/useHost';
import { viewIdFor } from '../host/viewIds';
import WebPane from '../host/WebPane';
import { inbox } from '../mock/work';
import type { PaneProps } from '../workspace/registry';
import './panes.css';

/**
 * Work email is view-only: no compose, reply or agent actions (spec §9.2). In the shell it's the real
 * web mail in Work's session, kept awake by default; agents never read it.
 */
export default function EmailPane({ workspaceId, paneId, url, keepAwake }: PaneProps) {
  if (getHost()) {
    if (!url) return <p className="pane-empty pane-body">Set the work email address in local.json</p>;
    return (
      <div className="browser">
        <WebPane viewId={viewIdFor(workspaceId, paneId)} workspace={workspaceId} url={url} keepAwake={keepAwake ?? true} tabsIn="none" />
      </div>
    );
  }
  return (
    <div className="pane-body">
      <h3 className="pane-title">
        Work email <span className="badge">View only</span>
      </h3>
      <ul className="inbox">
        {inbox.map((m) => (
          <li key={m.id} className="inbox__row">
            <span className="inbox__from">{m.from}</span>
            <span className="inbox__subject">{m.subject}</span>
            <span className="inbox__at">{m.at}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
