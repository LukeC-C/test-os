import type { FileNode } from './work';
import { classIds } from './school';

/** The Admin file browser's mock home folder. */
export const homeTree: FileNode[] = [
  { name: 'Documents', children: [{ name: 'Resume.docx' }, { name: 'Taxes 2026.pdf' }, { name: 'Lease.pdf' }] },
  {
    name: 'Notes',
    children: classIds.map((c) => ({ name: c, children: [{ name: 'lecture-notes.md' }, { name: 'agent-notes.md' }] })),
  },
  {
    name: 'Projects',
    children: [
      { name: 'workspace-os', children: [{ name: 'prototype' }, { name: 'docs' }, { name: 'README.md' }] },
      { name: 'dashboard', children: [{ name: 'src' }, { name: 'README.md' }] },
    ],
  },
];
