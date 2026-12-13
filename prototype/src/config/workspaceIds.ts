// The Workspaces, in their own module so the shell's main process can use them without zod.
export const workspaceIds = ['school', 'work', 'personal', 'design', 'shopping', 'calendar', 'admin'] as const;
export type WorkspaceId = (typeof workspaceIds)[number];
