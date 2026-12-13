import type { WorkspaceId } from '../config/schema';

/**
 * Web view ids, shared by the UI and the shell: `<ws>:<paneId>`, `<ws>:<paneId>:<tabId>` for a pane's own
 * tabs, and `<ws>:tab:<tabId>` for Workspace tabs. Closing by prefix relies on this shape.
 */
export function viewIdFor(ws: WorkspaceId, paneId: string, tabId?: string): string {
  return tabId === undefined ? `${ws}:${paneId}` : `${ws}:${paneId}:${tabId}`;
}
