// Reads one freedesktop .desktop file (design §6.2). Only the [Desktop Entry] group counts: action groups
// such as [Desktop Action new] carry their own Name and Icon, which must not leak into the app's.
import type { DesktopApp } from '../../prototype/src/host/bridge';

export type { DesktopApp };

/** The app a .desktop file describes, or null when it isn't one a person launches from a menu. */
export function parseDesktopEntry(text: string, id: string): DesktopApp | null {
  const keys = new Map<string, string>();
  let inMain = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('[')) {
      inMain = line === '[Desktop Entry]';
      continue;
    }
    if (!inMain) continue;
    const eq = line.indexOf('=');
    if (eq < 0) continue;
    const key = line.slice(0, eq).trim();
    if (!keys.has(key)) keys.set(key, line.slice(eq + 1).trim()); // the first of a repeated key wins
  }
  if (keys.get('Type') !== 'Application') return null;
  if (keys.get('NoDisplay') === 'true' || keys.get('Hidden') === 'true') return null;
  const name = keys.get('Name');
  if (!name || !keys.get('Exec')) return null;
  return { id, name, icon: keys.get('Icon') || null, wmClass: keys.get('StartupWMClass') || null };
}
