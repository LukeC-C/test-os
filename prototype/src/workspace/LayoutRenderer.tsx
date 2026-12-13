import { Fragment } from 'react';
import { Group, Panel, Separator, type Layout } from 'react-resizable-panels';
import type { LayoutNode, WorkspaceId } from '../config/schema';
import { layoutSignature } from './layoutSignature';
import { paneRegistry } from './registry';

export const layoutKeyPrefix = (ws: WorkspaceId) => `wos.layout.${ws}.`;

type Saved = Record<string, Layout>;

function load(key: string): Saved {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '{}') as Saved;
  } catch {
    return {};
  }
}

function Node({ node, ws, storageKey }: { node: LayoutNode; ws: WorkspaceId; storageKey: string }) {
  if (node.type === 'pane') {
    const Pane = paneRegistry[node.pane];
    return (
      <section className="pane" data-pane-kind={node.pane} data-pane-id={node.id}>
        {Pane ? (
          <Pane workspaceId={ws} paneId={node.id} label={node.label} url={node.url} keepAwake={node.keepAwake} />
        ) : (
          <div className="pane-placeholder">{node.pane}</div>
        )}
      </section>
    );
  }
  const saved = load(storageKey)[node.id];
  return (
    <Group
      id={`${ws}.${node.id}`}
      className="split"
      orientation={node.dir === 'row' ? 'horizontal' : 'vertical'}
      defaultLayout={saved}
      onLayoutChanged={(layout) => {
        const all = load(storageKey);
        all[node.id] = layout;
        localStorage.setItem(storageKey, JSON.stringify(all));
      }}
    >
      {node.children.map((child, i) => (
        <Fragment key={child.id}>
          {i > 0 && <Separator className="split__handle" />}
          <Panel id={child.id} defaultSize={`${node.sizes[i]}%`} minSize="8%">
            <Node node={child} ws={ws} storageKey={storageKey} />
          </Panel>
        </Fragment>
      ))}
    </Group>
  );
}

/** Nested resizable panes; sizes are saved per Workspace and per layout structure (Review Focus 4). */
export default function LayoutRenderer({ workspaceId, layout }: { workspaceId: WorkspaceId; layout: LayoutNode }) {
  const storageKey = layoutKeyPrefix(workspaceId) + layoutSignature(layout);
  return (
    <div className="layout" key={storageKey}>
      <Node node={layout} ws={workspaceId} storageKey={storageKey} />
    </div>
  );
}
