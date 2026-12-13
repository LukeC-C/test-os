import { net, protocol } from 'electron';
import { realpathSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/** Must run before app ready: app:// behaves like https for storage, fetch and module scripts. */
export function registerAppScheme(): void {
  protocol.registerSchemesAsPrivileged([
    { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } },
  ]);
}

/** Maps app://shell/<path> to a file inside uiDir; null for other hosts or anything that escapes uiDir. */
export function resolveAppPath(uiDir: string, url: string): string | null {
  const m = /^app:\/\/shell(\/[^?#]*)?(?:[?#].*)?$/.exec(url);
  if (!m) return null;
  let rel: string;
  try {
    rel = decodeURIComponent(m[1] ?? '/');
  } catch {
    return null;
  }
  if (rel.split(/[\\/]/).includes('..')) return null;
  rel = rel.replace(/^\/+/, '') || 'index.html';
  const root = path.resolve(uiDir);
  const full = path.resolve(root, rel);
  if (!full.startsWith(root + path.sep)) return null;
  return full;
}

/** Where app icons may come from: the system's and the user's data dirs, and the Nix store they point into. */
export const iconRoots = (): string[] => ['/run/current-system/sw/share', '/nix/store', path.join(os.homedir(), '.local/share')];

const ICON_EXT = /\.(png|svg|xpm)$/i;

/** Maps app://icon/<absolute path> to an image file under one of `roots`, judged after symlinks resolve. */
export function resolveIconPath(url: string, roots: string[], real: (p: string) => string = realpathSync): string | null {
  const m = /^app:\/\/icon(\/[^?#]*)(?:[?#].*)?$/.exec(url);
  if (!m) return null;
  let file: string;
  try {
    file = decodeURIComponent(m[1]);
  } catch {
    return null;
  }
  if (file.split('/').includes('..') || !ICON_EXT.test(file)) return null;
  // Judged only where it really is: data dirs such as /etc/profiles/per-user/*/share are symlinks into the
  // store, and a root may itself be a symlink (/run/current-system is one).
  const realRoots = roots.flatMap((r) => {
    try {
      return [r, real(r)];
    } catch {
      return [r];
    }
  });
  const under = (p: string) => realRoots.some((r) => p.startsWith(r.replace(/\/+$/, '') + '/'));
  let actual: string;
  try {
    actual = real(file);
  } catch {
    return null;
  }
  return under(actual) && ICON_EXT.test(actual) ? actual : null;
}

/** Serves the UI on the default session only; web views use persist:ws-* sessions and can't load it. */
export function registerAppProtocol(uiDir: string): void {
  protocol.handle('app', (req) => {
    const file = new URL(req.url).host === 'icon' ? resolveIconPath(req.url, iconRoots()) : resolveAppPath(uiDir, req.url);
    if (!file) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
}
