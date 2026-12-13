import { useState } from 'react';
import { projectTree, sampleCode, type FileNode } from '../mock/work';
import { getHost } from '../host/useHost';
import { viewIdFor } from '../host/viewIds';
import WebPane from '../host/WebPane';
import type { PaneProps } from '../workspace/registry';
import { BrowserView } from './BrowserPane';
import './panes.css';
import SampleTag from '../ui/SampleTag';

function Tree({ nodes }: { nodes: FileNode[] }) {
  return (
    <ul role="group">
      {nodes.map((n) => (
        <li key={n.name} role="treeitem" aria-selected={false} aria-expanded={n.children ? true : undefined}>
          <span className="tree__name">{n.children ? `▾ ${n.name}` : n.name}</span>
          {n.children && <Tree nodes={n.children} />}
        </li>
      ))}
    </ul>
  );
}

/** Browser for the general agent, project space for the projects agent, switched by tabs (spec §9.2). */
export default function WorkTabsPane({ workspaceId, paneId, url, keepAwake }: PaneProps) {
  const [tab, setTab] = useState<'Browser' | 'Project'>('Browser');
  return (
    <div className="worktabs">
      <div className="worktabs__bar">
        {(['Browser', 'Project'] as const).map((t) => (
          <button key={t} className="worktabs__tab" aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      {tab === 'Browser' ? (
        getHost() ? (
          <WebPane viewId={viewIdFor(workspaceId, paneId)} workspace={workspaceId} url={url ?? ''} keepAwake={keepAwake ?? false} tabsIn="none" />
        ) : (
          <BrowserView label="Policy library" strip={false} />
        )
      ) : (
        <div className="project">
          <SampleTag />
          <div className="tree" role="tree" aria-label="Project files">
            <Tree nodes={projectTree} />
          </div>
          <pre className="project__code">
            <code>{sampleCode}</code>
          </pre>
        </div>
      )}
    </div>
  );
}
