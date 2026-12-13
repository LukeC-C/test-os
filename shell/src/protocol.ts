import { net, protocol } from 'electron';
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

/** Serves the UI on the default session only; web views use persist:ws-* sessions and can't load it. */
export function registerAppProtocol(uiDir: string): void {
  protocol.handle('app', (req) => {
    const file = resolveAppPath(uiDir, req.url);
    if (!file) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
}
