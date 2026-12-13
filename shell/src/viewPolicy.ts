// Pure rules for web views, kept apart from Electron so they're unit-tested.
import type { WorkspaceId } from '../../prototype/src/config/schema';

export { viewIdFor } from '../../prototype/src/host/viewIds';

/** One persistent session per Workspace, kept on disk like a normal browser (design §7.3). */
export function partitionFor(ws: WorkspaceId): string {
  return `persist:ws-${ws}`;
}

/** Electron's user agent minus the app and Electron tokens, so sites see ordinary Chrome (design §7.2). */
export function chromeUserAgent(electronUA: string): string {
  return electronUA
    .replace(/ workspace-os\/\S+/i, '')
    .replace(/ Electron\/\S+/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** The shell UI's own origin, which a web view must never load (design §7.6). */
export function isShellUrl(url: string): boolean {
  return /^app:/i.test(url.trim());
}

/** Whether a view id falls under a close prefix: the id itself, its children, or everything after a trailing colon. */
export function matchesPrefix(id: string, prefix: string): boolean {
  if (prefix.endsWith(':')) return id.startsWith(prefix);
  return id === prefix || id.startsWith(`${prefix}:`);
}
