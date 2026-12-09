import type { LayoutNode } from '../config/schema';

/** Structure-only fingerprint of a layout tree (ids, directions, kinds; not sizes). */
export function layoutSignature(node: LayoutNode): string {
  if (node.type === 'pane') return node.id === node.pane ? node.id : `${node.id}=${node.pane}`;
  return `${node.dir}:${node.id}(${node.children.map(layoutSignature).join(',')})`;
}
