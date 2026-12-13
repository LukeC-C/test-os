// The Chrome fallback (design §6.4): a site that won't work in a pane opens in real Chrome, in a profile
// and window class of its own per Workspace, so KWin's rules can treat it as that Workspace's window.
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

export const WORKSPACE_ID = /^[a-z][a-z0-9-]{0,31}$/;

export function chromeArgs(ws: string, url: string, home: string): string[] {
  return [
    '--ozone-platform=x11',
    `--class=wos-chrome-${ws}`,
    `--user-data-dir=${path.join(home, '.local/share/workspace-os/chrome', ws)}`,
    url,
  ];
}

/** Opens `url` in the Workspace's own Chrome. Anything but an http(s) URL or a plain Workspace id is ignored. */
export function openInChrome(ws: unknown, url: unknown, run = spawn): boolean {
  if (typeof ws !== 'string' || !WORKSPACE_ID.test(ws) || typeof url !== 'string') return false;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
  const child = run('google-chrome-stable', chromeArgs(ws, u.toString(), os.homedir()), { detached: true, stdio: 'ignore' });
  child.on('error', () => {});
  child.unref();
  return true;
}
