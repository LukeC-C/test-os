import { useState } from 'react';
import { homeTree } from '../mock/files';
import type { FileNode } from '../mock/work';
import type { TabProps } from '../workspace/registry';
import '../admin/admin.css';
import SampleTag from '../ui/SampleTag';

function Node({ node }: { node: FileNode }) {
  const [open, setOpen] = useState(false);
  if (!node.children)
    return (
      <li role="treeitem" aria-selected={false} className="files__file">
        {node.name}
      </li>
    );
  return (
    <li role="treeitem" aria-selected={false} aria-expanded={open}>
      <button className="files__folder" onClick={() => setOpen(!open)}>
        <span aria-hidden="true">{open ? '▾' : '▸'}</span> {node.name}
      </button>
      {open && (
        <ul role="group">
          {node.children.map((c) => (
            <Node key={c.name} node={c} />
          ))}
        </ul>
      )}
    </li>
  );
}

/** Admin file browser over a mock home folder (Phase 2 swaps in the real file system). */
export default function FilesTab(_: TabProps) {
  return (
    <div className="files">
      <SampleTag />
      <ul className="files__tree" role="tree" aria-label="Files">
        {homeTree.map((n) => (
          <Node key={n.name} node={n} />
        ))}
      </ul>
    </div>
  );
}
