// Native apps (design §6.2, §6.8): Personal's App Field lists the installed apps with their own icons and
// launches them through kstart, Alt+Space opens the launcher in a window of its own that takes the
// keyboard, and "Open in Chrome" runs Chrome with the Workspace's own profile and window class.
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { startFixture, type Fixture } from './fixtures/server';
import { inView, launchShell, openSeeded, tempHome, until, type Shell } from './launch';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
let fx: Fixture;
let shell: Shell | null = null;
let server: net.Server | null = null;
let clients: net.Socket[] = [];
beforeAll(async () => {
  fx = await startFixture();
});
afterAll(() => fx.close());
afterEach(async () => {
  await shell?.close();
  shell = null;
  for (const c of clients) c.destroy();
  clients = [];
  await new Promise<void>((r) => (server ? server.close(() => r()) : r()));
  server = null;
});

// A 1×1 PNG: enough for the page to decode it, which shows the icon protocol served the file.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

function write(file: string, data: string | Buffer, mode?: number): void {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, data);
  if (mode) chmodSync(file, mode);
}

/** Stand-ins for kstart, Chrome and busctl (KWin over D-Bus) that log their arguments. */
function stubBin(): { dir: string; kstart: string; chrome: string; busctl: string } {
  const dir = mkdtempSync(path.join(tmpdir(), 'wos-bin-'));
  const kstart = path.join(dir, 'kstart.log');
  const chrome = path.join(dir, 'chrome.log');
  const busctl = path.join(dir, 'busctl.log');
  write(path.join(dir, 'kstart'), `#!/bin/sh\necho "$@" >> "${kstart}"\n`, 0o755);
  write(path.join(dir, 'google-chrome-stable'), `#!/bin/sh\necho "$@" >> "${chrome}"\n`, 0o755);
  write(path.join(dir, 'busctl'), `#!/bin/sh\necho "$@" >> "${busctl}"\ncase "$*" in *loadScript*) echo "i 3" ;; esac\n`, 0o755);
  return { dir, kstart, chrome, busctl };
}

const logOf = (file: string) => async () => {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return '';
  }
};

async function start(opts: { url?: string; system?: object } = {}): Promise<{ s: Shell; bin: ReturnType<typeof stubBin>; runtime: string }> {
  const home = tempHome();
  const data = path.join(home, '.local/share');
  write(path.join(data, 'applications/vlc.desktop'), '[Desktop Entry]\nType=Application\nName=VLC media player\nIcon=vlc\nExec=vlc %U\n');
  write(path.join(data, 'applications/org.kde.konsole.desktop'), '[Desktop Entry]\nType=Application\nName=Konsole\nExec=konsole\n');
  write(path.join(data, 'icons/hicolor/64x64/apps/vlc.png'), PNG);
  const local = {
    ...(opts.system ? { system: opts.system } : {}),
    workspaces: {
      school: { layout: { children: [{ id: 'main', children: [{ id: 'work', children: [{ id: 'browser', url: opts.url ?? `${fx.url}/a` }] }] }] } },
    },
  };
  writeFileSync(path.join(home, '.config', 'workspace-os', 'local.json'), JSON.stringify(local));
  const sock = path.join(mkdtempSync(path.join(tmpdir(), 'wos-keys-')), 'keys.sock');
  server = net.createServer((c) => clients.push(c));
  await new Promise<void>((r) => server!.listen(sock, () => r()));
  const bin = stubBin();
  const runtime = mkdtempSync(path.join(tmpdir(), 'wos-runtime-'));
  const s = await launchShell({
    home,
    env: {
      WOS_KEYS_SOCKET: sock,
      PATH: `${bin.dir}:${process.env.PATH}`,
      XDG_DATA_HOME: data,
      XDG_DATA_DIRS: mkdtempSync(path.join(tmpdir(), 'wos-nodata-')), // no system apps: the list is only ours
      XDG_RUNTIME_DIR: runtime,
    },
  });
  await until(async () => clients.length, (n) => n > 0, 'feed connection');
  return { s, bin, runtime };
}

const send = (...events: object[]) => {
  for (const c of clients) c.write(events.map((e) => `${JSON.stringify(e)}\n`).join(''));
};
const altSpace = () => send({ kind: 'down', token: 'Alt' }, { kind: 'down', token: 'Space' }, { kind: 'up', token: 'Space' }, { kind: 'up', token: 'Alt' });
type LauncherState = { visible: boolean; focused: boolean } | null;
const launcherState = (s: Shell): Promise<LauncherState> =>
  s.app.evaluate(({ BrowserWindow }: Any) => {
    const w = BrowserWindow.getAllWindows().find((x: Any) => x.getTitle() === 'wos-launcher');
    return w ? { visible: w.isVisible(), focused: w.isFocused() } : null;
  });
async function launcherPage(s: Shell): Promise<Any> {
  for (let i = 0; i < 100; i++) {
    for (const p of s.app.windows()) if ((await p.title()) === 'wos-launcher') return p;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('launcher page never appeared');
}

it("Personal's App Field shows the installed apps with their own icons and launches them through kstart", async () => {
  const { s, bin } = await start();
  shell = s;
  await openSeeded(s, 'personal', ['personal']);
  const vlc = s.ui.locator('[data-app-id="vlc"]');
  await vlc.waitFor();
  await until<number>(() => vlc.locator('img').evaluate((img: HTMLImageElement) => img.complete ? img.naturalWidth : 0), (w) => w === 1, 'VLC icon decoded');
  expect(await s.ui.locator('[data-app-id="gmail"]').count()).toBe(1); // a web app from the config
  expect(await s.ui.locator('[data-app-id="org.kde.konsole"]').count()).toBe(0); // Admin by default
  await vlc.click();
  expect(await until(logOf(bin.kstart), (l) => l.includes('--application vlc'), 'kstart')).toBe('--application vlc\n');
});

it('Alt+Space opens the launcher in its own focused window; Enter launches and hides it', async () => {
  const { s, bin } = await start();
  shell = s;
  altSpace();
  await until<LauncherState>(() => launcherState(s), (st) => st?.visible === true && st.focused === true, 'launcher shown with focus');
  const page = await launcherPage(s);
  await page.getByRole('option', { name: 'VLC media player' }).waitFor();
  await page.keyboard.type('vl');
  await page.keyboard.press('Enter');
  await until(logOf(bin.kstart), (l) => l.includes('--application vlc'), 'kstart');
  await until<LauncherState>(() => launcherState(s), (st) => st?.visible === false, 'launcher hidden');

  // Escape shuts it without launching anything.
  altSpace();
  await until<LauncherState>(() => launcherState(s), (st) => st?.visible === true, 'launcher shown again');
  await page.getByRole('searchbox', { name: 'Search apps' }).waitFor();
  await page.keyboard.press('Escape');
  await until<LauncherState>(() => launcherState(s), (st) => st?.visible === false, 'launcher hidden after Escape');
  expect(await logOf(bin.kstart)()).toBe('--application vlc\n');
});

it("Open in Chrome runs Chrome in the Workspace's own profile and window class", async () => {
  const { s, bin } = await start();
  shell = s;
  await openSeeded(s, 'school', ['school']);
  await s.ui.getByRole('button', { name: 'Open in Chrome' }).click();
  const line = await until(logOf(bin.chrome), (l) => l.length > 0, 'chrome');
  expect(line.trim()).toBe(
    `--ozone-platform=x11 --class=wos-chrome-school --user-data-dir=${s.home}/.local/share/workspace-os/chrome/school ${fx.url}/a`,
  );
});

// Risk check #7 (design §7.2): a service that refuses sign-in in panes opens in the Workspace's Chrome.
it("a pane sent to a Chrome-only host opens it in the Workspace's Chrome instead, by redirect or pop-up", async () => {
  const signin = `${fx.url.replace('127.0.0.1', 'localhost')}/signin`;
  const chromeLine = (url: string) => `--ozone-platform=x11 --class=wos-chrome-school --user-data-dir=${shell!.home}/.local/share/workspace-os/chrome/school ${url}`;
  const { s, bin } = await start({ system: { chromeOnly: ['localhost'] }, url: `${fx.url}/redirect?to=${encodeURIComponent(signin)}` });
  shell = s;
  await openSeeded(s, 'school', ['school']);
  const first = await until(logOf(bin.chrome), (l) => l.length > 0, 'chrome after redirect');
  expect(first).toBe(`${chromeLine(signin)}\n`);
  const paneUrl = (): Promise<string> => s.app.evaluate(() => (globalThis as Any).__wos.views.contentsOf('school:browser:t1')?.getURL() ?? '');
  expect(await paneUrl()).not.toContain('localhost');

  await s.app.evaluate((_e: Any, url: string) => (globalThis as Any).__wos.views.contentsOf('school:browser:t1').loadURL(url), `${fx.url}/b`);
  await until(paneUrl, (u) => u.endsWith('/b'), 'pane on /b');
  await inView(s, 'school:browser:t1', `window.open(${JSON.stringify(`${signin}?popup=1`)}, 'x', 'width=400,height=500'); 1`);
  const both = await until(logOf(bin.chrome), (l) => l.split('\n').length > 2, 'chrome after pop-up');
  expect(both).toBe(`${chromeLine(signin)}\n${chromeLine(`${signin}?popup=1`)}\n`);
  const popups = await s.app.evaluate(({ BrowserWindow }: Any) => BrowserWindow.getAllWindows().filter((w: Any) => w.webContents.getURL().includes('signin')).length);
  expect(popups).toBe(0);
  expect(await paneUrl()).toMatch(/\/b$/);
});

it("a running lock hides other Workspaces' apps through KWin, and they won't launch", async () => {
  const { s, bin, runtime } = await start();
  shell = s;
  const lock = { locks: [{ workspaceId: 'school', type: 'in', endsAt: Date.now() + 600_000 }] };
  await s.ui.evaluate((l: unknown) => localStorage.setItem('wos.locks', JSON.stringify({ state: l, version: 0 })), lock);
  await s.ui.reload();
  await s.ui.waitForSelector('[data-testid="shell"]');
  const script = path.join(runtime, 'wos-locks.js');
  await until(logOf(bin.busctl), (l) => /Script3 org\.kde\.kwin\.Script run/.test(l) && readFileSync(script, 'utf8').includes('"desktop":["vlc"]'), 'lock script run');
  expect(readFileSync(script, 'utf8')).toContain('"wos-chrome-personal"');
  expect(readFileSync(script, 'utf8')).not.toContain('"wos-chrome-school"');
  // VLC is Personal's (shut); Konsole is Admin's (always open).
  await s.ui.evaluate(() => {
    const wos = (window as unknown as { wos: { apps: { launch(id: string): void } } }).wos;
    wos.apps.launch('vlc');
    wos.apps.launch('org.kde.konsole');
  });
  expect(await until(logOf(bin.kstart), (l) => l.length > 0, 'kstart')).toBe('--application org.kde.konsole\n');
});
