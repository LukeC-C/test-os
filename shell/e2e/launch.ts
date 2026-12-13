// Launches the built shell under Playwright's Electron support, isolated in temp folders.
import { mkdtempSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
// Playwright is preinstalled globally on the dev machine; its types aren't, so these stay loose.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const { _electron } = require('playwright') as Any;
const electronPath = require('electron') as unknown as string;

export const shellDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const uiDir = path.resolve(shellDir, '../prototype/dist');

export interface Shell {
  app: Any;
  ui: Any;
  home: string;
  configDir: string;
  close(): Promise<void>;
}

export function tempHome(): string {
  const home = mkdtempSync(path.join(os.tmpdir(), 'wos-home-'));
  mkdirSync(path.join(home, '.config', 'workspace-os'), { recursive: true });
  return home;
}

/** The shell UI's page: the web contents loaded from app://shell. */
export async function uiPage(app: Any): Promise<Any> {
  for (let i = 0; i < 100; i++) {
    const page = app.windows().find((p: Any) => p.url().startsWith('app://shell'));
    if (page) return page;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('shell UI page never appeared');
}

export async function launchShell(opts: { home?: string; env?: Record<string, string>; args?: string[] } = {}): Promise<Shell> {
  const home = opts.home ?? tempHome();
  const configDir = path.join(home, '.config', 'workspace-os');
  const env: Record<string, string> = { ...(process.env as Record<string, string>) };
  delete env.XDG_CONFIG_HOME;
  Object.assign(env, { HOME: home, WOS_TEST: '1', WOS_CONFIG_DIR: configDir, WOS_UI_DIR: uiDir }, opts.env);
  const app = await _electron.launch({
    executablePath: electronPath,
    args: ['--no-sandbox', '--ozone-platform=x11', ...(opts.args ?? []), path.join(shellDir, 'dist', 'main.js')],
    env,
  });
  const ui = await uiPage(app);
  await ui.waitForSelector('[data-testid="shell"]');
  return { app, ui, home, configDir, close: () => app.close() };
}

/** Console errors the shell recorded from its own web contents (main-process test hook). */
export function consoleErrors(shell: Shell): Promise<string[]> {
  return shell.app.evaluate(() => (globalThis as Any).__wos.consoleErrors);
}

/** The overlay window's page (toasts, music, popups and tooltips render there). */
export async function overlayPage(shell: Shell): Promise<Any> {
  for (let i = 0; i < 100; i++) {
    for (const p of shell.app.windows()) if ((await p.title()) === 'wos-overlay') return p;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('overlay page never appeared');
}

export const until = async <T>(fn: () => Promise<T>, ok: (v: T) => boolean, what: string, ms = 10_000): Promise<T> => {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn();
    if (ok(v)) return v;
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}: ${JSON.stringify(v)}`);
    await new Promise((r) => setTimeout(r, 100));
  }
};

/** Opens `ws` from Home with every listed Workspace already open and signed in. */
export async function openSeeded(s: Shell, ws: string, open: string[]): Promise<void> {
  const state = { open, lastUsed: ws, tabs: {}, activeTab: {}, volume: 50, prereqPassed: open };
  await s.ui.evaluate((st: unknown) => localStorage.setItem('wos.shell', JSON.stringify({ state: st, version: 0 })), state);
  await s.ui.reload();
  await s.ui.waitForSelector('[data-testid="shell"]');
  await s.ui.locator(`nav[aria-label="Open workspaces"] button[aria-label="${ws[0].toUpperCase()}${ws.slice(1)}"]`).click();
}

/** Goes Home (Ctrl+Super) and opens the named Workspace from the open-Workspaces row. */
export async function switchWorkspace(s: Shell, name: string): Promise<void> {
  await s.ui.keyboard.down('Control');
  await s.ui.keyboard.down('Meta');
  await s.ui.keyboard.up('Meta');
  await s.ui.keyboard.up('Control');
  await s.ui.locator(`nav[aria-label="Open workspaces"] button[aria-label="${name}"]`).click();
}

/** Runs `code` in a web view's page, as if from a click (so pop-ups and screen share are allowed). */
export function inView(s: Shell, id: string, code: string): Promise<Any> {
  return s.app.evaluate(
    (_e: Any, a: { id: string; code: string }) => (globalThis as Any).__wos.views.contentsOf(a.id).executeJavaScript(a.code, true),
    { id, code },
  );
}
