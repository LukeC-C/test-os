/** Design ideas board (spec §9.4): one status per idea, shown as a coloured dot. */
export type IdeaStatus = 'not-started' | 'in-progress' | 'stuck' | 'completed';

export interface Idea {
  id: string;
  text: string;
  status: IdeaStatus;
  author: 'user' | (string & {});
}

/** An agent's request to change the board; applied on approval or at once with standing permission. */
export interface Proposal {
  id: string;
  agentId: string;
  op: 'add' | 'remove';
  text?: string;
  ideaId?: string;
}

const order: IdeaStatus[] = ['not-started', 'in-progress', 'stuck', 'completed'];
const colors = { 'not-started': 'red', 'in-progress': 'yellow', stuck: 'orange', completed: 'green' } as const;

export const statusColor = (s: IdeaStatus): 'red' | 'yellow' | 'orange' | 'green' => colors[s];
export const nextStatus = (s: IdeaStatus): IdeaStatus => order[(order.indexOf(s) + 1) % order.length];
export const STATUS_LABEL: Record<IdeaStatus, string> = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  stuck: 'Stuck',
  completed: 'Completed',
};

/** Trimmed, lowercased, whitespace collapsed: two texts that differ only in these are the same idea. */
export const normalize = (t: string) => t.trim().toLowerCase().replace(/\s+/g, ' ');
