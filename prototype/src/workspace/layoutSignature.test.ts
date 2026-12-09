import type { LayoutNode } from '../config/schema';
import { layoutSignature } from './layoutSignature';

const a: LayoutNode = {
  type: 'split', id: 'root', dir: 'row', sizes: [60, 40],
  children: [{ type: 'pane', id: 'chat', pane: 'chat' }, { type: 'pane', id: 'todo', pane: 'todo' }],
};

it('ignores sizes (Review Focus 4)', () => {
  expect(layoutSignature({ ...a, sizes: [30, 70] })).toBe(layoutSignature(a));
});

it('changes when the tree changes (Review Focus 4)', () => {
  const b = { ...a, children: [(a as any).children[0], { type: 'pane', id: 'notes', pane: 'notes' }] } as LayoutNode;
  expect(layoutSignature(b)).not.toBe(layoutSignature(a));
  expect(layoutSignature({ ...a, dir: 'column' } as LayoutNode)).not.toBe(layoutSignature(a));
});

it('reads as a compact tree', () => {
  expect(layoutSignature(a)).toBe('row:root(chat,todo)');
});
