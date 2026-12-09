import type { WorkspaceId } from '../config/schema';
import { isAccessible, type Lock } from '../locks/locks';

export interface AgentNotification {
  id: string;
  workspaceId: WorkspaceId;
  agentId: string;
  text: string;
  at: number;
}

/**
 * Home stack contents: newest last, at most `max`, the rest counted.
 * Notifications from an inaccessible (locked) Workspace are held back, not dropped.
 */
export function visibleNotifications(
  all: AgentNotification[],
  locks: Lock[],
  now: number,
  max: number,
): { shown: AgentNotification[]; hidden: number } {
  const open = all.filter((n) => isAccessible(n.workspaceId, locks, now)).sort((a, b) => a.at - b.at);
  const shown = open.slice(-max);
  return { shown, hidden: open.length - shown.length };
}
