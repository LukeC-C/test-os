// What the launcher offers (design §6.2): native apps and web apps, minus those in Workspaces a lock shuts.
import type { WebApp, WorkspaceId } from '../config/schema';
import { useShellStore } from '../shell/store';
import type { DesktopApp } from './bridge';

export type LauncherItem = { kind: 'app'; app: DesktopApp; workspace: WorkspaceId } | { kind: 'web'; web: WebApp };

const nameOf = (i: LauncherItem) => (i.kind === 'app' ? i.app.name : i.web.name);

/** Matches by name, case-insensitively: names that start with the query first, then by name. */
export function launcherItems(
  apps: DesktopApp[],
  webApps: WebApp[],
  tagOf: (id: string) => WorkspaceId,
  locked: (ws: WorkspaceId) => boolean,
  query: string,
): LauncherItem[] {
  const q = query.trim().toLowerCase();
  const items: LauncherItem[] = [
    ...apps.map((app): LauncherItem => ({ kind: 'app', app, workspace: tagOf(app.id) })),
    ...webApps.map((web): LauncherItem => ({ kind: 'web', web })),
  ];
  const rank = (i: LauncherItem) => (nameOf(i).toLowerCase().startsWith(q) ? 0 : 1);
  return items
    .filter((i) => !locked(i.kind === 'app' ? i.workspace : i.web.workspace))
    .filter((i) => nameOf(i).toLowerCase().includes(q))
    .sort((a, b) => rank(a) - rank(b) || nameOf(a).localeCompare(nameOf(b)));
}

/** A web app opens as a browser tab in its own Workspace, and the shell goes there. */
export function openWebApp(web: WebApp): void {
  const shell = useShellStore.getState();
  if (!shell.openWorkspace(web.workspace)) return;
  shell.openTab(web.workspace, { kind: 'browser', title: web.name, params: { url: web.url } });
}
