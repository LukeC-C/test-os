// Native apps (design §6.2): what the launcher and the App Field list, their icons, and launching them.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type DesktopApp, parseDesktopEntry } from './desktopEntry';

/** XDG data dirs, most specific first: the user's own, then the system's. */
export function dataDirs(env = process.env, home = os.homedir()): string[] {
  const user = env.XDG_DATA_HOME || path.join(home, '.local/share');
  const system = (env.XDG_DATA_DIRS || '/run/current-system/sw/share:/usr/local/share:/usr/share').split(':').filter(Boolean);
  return [...new Set([user, ...system])];
}

export const appDirs = (dirs = dataDirs()): string[] => dirs.map((d) => path.join(d, 'applications'));

export const iconUrl = (file: string): string => `app://icon${file.split('/').map(encodeURIComponent).join('/')}`;

const SIZES = ['256x256', '128x128', '64x64', '48x48', 'scalable'];
const EXTS = ['.png', '.svg', '.xpm'];

/** The icon file for a theme name, as an app://icon URL: hicolor from the largest size down, then pixmaps. */
export function resolveIcon(name: string, dirs: string[]): string | null {
  if (path.isAbsolute(name)) return existsSync(name) ? iconUrl(name) : null;
  if (name.includes('/')) return null;
  const candidates = (dir: string) => [
    ...SIZES.flatMap((size) => EXTS.map((ext) => path.join(dir, 'icons/hicolor', size, 'apps', name + ext))),
    ...EXTS.map((ext) => path.join(dir, 'pixmaps', name + ext)),
  ];
  for (const dir of dirs) {
    for (const file of candidates(dir)) if (existsSync(file)) return iconUrl(file);
  }
  return null;
}

function desktopFiles(root: string, rel = ''): string[] {
  let names: string[];
  try {
    names = readdirSync(path.join(root, rel));
  } catch {
    return [];
  }
  return names.sort().flatMap((name) => {
    const r = rel ? `${rel}/${name}` : name;
    if (name.endsWith('.desktop')) return [r];
    try {
      return statSync(path.join(root, r)).isDirectory() ? desktopFiles(root, r) : [];
    } catch {
      return [];
    }
  });
}

/** Every launchable app once (the first directory that has an id wins, as XDG says), sorted by name. */
export function listApps(dirs = appDirs(), iconDirs = dataDirs()): DesktopApp[] {
  const seen = new Map<string, DesktopApp | null>();
  for (const dir of dirs) {
    for (const rel of desktopFiles(dir)) {
      const id = rel.slice(0, -'.desktop'.length).replaceAll('/', '-');
      if (seen.has(id)) continue;
      let text: string;
      try {
        text = readFileSync(path.join(dir, rel), 'utf8');
      } catch {
        continue;
      }
      const app = parseDesktopEntry(text, id);
      seen.set(id, app && { ...app, icon: app.icon && resolveIcon(app.icon, iconDirs) });
    }
  }
  return [...seen.values()].filter((a): a is DesktopApp => a !== null).sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Launches a listed app through KDE, so it gets startup feedback and its own scope. Unknown ids are
 * ignored, and so are apps a lock shuts (design §6.8).
 */
export function launchApp(id: unknown, known: () => DesktopApp[] = listApps, run = spawn, locked: (id: string) => boolean = () => false): boolean {
  if (typeof id !== 'string' || locked(id) || !known().some((a) => a.id === id)) return false;
  const child = run('kstart', ['--application', id], { detached: true, stdio: 'ignore' });
  child.on('error', () => {});
  child.unref();
  return true;
}
