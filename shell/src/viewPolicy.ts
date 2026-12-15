// Pure rules for web views, kept apart from Electron so they're unit-tested.
import type { WorkspaceId } from '../../prototype/src/config/schema';
import type { NavCommand, TabsIn } from '../../prototype/src/host/bridge';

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

/**
 * Whether `url` is on a host listed in system.chromeOnly (or under one): services that refuse sign-in
 * in panes, which open in the Workspace's Chrome instead (design §7.2, risk check #7).
 */
export function chromeOnlyHost(url: string, list: readonly string[]): boolean {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
  const host = u.hostname.toLowerCase();
  return list.some((entry) => {
    const h = entry.trim().toLowerCase().replace(/^\*?\./, '');
    return h !== '' && (host === h || host.endsWith(`.${h}`));
  });
}

/** Whether a view id falls under a close prefix: the id itself, its children, or everything after a trailing colon. */
export function matchesPrefix(id: string, prefix: string): boolean {
  if (prefix.endsWith(':')) return id.startsWith(prefix);
  return id === prefix || id.startsWith(`${prefix}:`);
}

/**
 * What a page's request for a new window becomes (design §7.2): sized window.open calls are sign-in
 * pop-ups and get real windows; ordinary new-tab links open a tab where the pane allows, else in place.
 */
export function newWindowAction(d: { url: string; disposition: string; features: string }, tabsIn: TabsIn): 'popup' | 'tab' | 'same' {
  if (/(^|,)\s*(width|height)\s*=/i.test(d.features) || d.disposition === 'new-window') return 'popup';
  return tabsIn === 'none' ? 'same' : 'tab';
}

/** The browser keys a pane handles itself (design §7.2). Anything else goes to the page. */
export function paneKey(input: { key: string; control: boolean; alt: boolean; shift: boolean }): NavCommand | 'focusAddress' | 'find' | null {
  const { control, alt, shift } = input;
  const key = input.key.length === 1 ? input.key.toLowerCase() : input.key;
  if (alt && !control && !shift) {
    if (key === 'ArrowLeft') return { type: 'back' };
    if (key === 'ArrowRight') return { type: 'forward' };
    return null;
  }
  if (!control || alt) return null;
  if (key === '+' || (key === '=' && !shift)) return { type: 'zoom', step: 1 };
  if (shift) return null;
  switch (key) {
    case 'l':
      return 'focusAddress';
    case 'r':
      return { type: 'reload' };
    case 'f':
      return 'find';
    case '-':
      return { type: 'zoom', step: -1 };
    case '0':
      return { type: 'zoom', step: 0 };
    default:
      return null;
  }
}
