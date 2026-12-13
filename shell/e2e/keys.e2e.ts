// Global keys (design §6.4): the keys daemon's feed drives the shortcuts even with a web view focused,
// pages never see Win combos, volume goes through wpctl, and without the daemon main fills in.
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { startFixture, type Fixture } from './fixtures/server';
import { inView, launchShell, openSeeded, overlayPage, tempHome, until, type Shell } from './launch';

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

const VIEW = 'school:browser:t1';

/** A wpctl stand-in that remembers the volume and logs every call. */
function stubWpctl(): { dir: string; log: string } {
  const dir = mkdtempSync(path.join(tmpdir(), 'wos-bin-'));
  const log = path.join(dir, 'calls.log');
  const level = path.join(dir, 'level');
  writeFileSync(level, '0.40');
  const script = `#!/bin/sh
echo "$@" >> "${log}"
case "$1" in
  set-volume) echo "$3" > "${level}" ;;
  get-volume) echo "Volume: $(cat "${level}")" ;;
esac
`;
  writeFileSync(path.join(dir, 'wpctl'), script);
  chmodSync(path.join(dir, 'wpctl'), 0o755);
  return { dir, log };
}

async function start(opts: { daemon: boolean }): Promise<{ s: Shell; log: string }> {
  const home = tempHome();
  const local = {
    workspaces: {
      school: { layout: { children: [{ id: 'main', children: [{ id: 'work', children: [{ id: 'browser', url: `${fx.url}/a` }] }] }] } },
    },
  };
  writeFileSync(path.join(home, '.config', 'workspace-os', 'local.json'), JSON.stringify(local));
  const sock = path.join(mkdtempSync(path.join(tmpdir(), 'wos-keys-')), 'keys.sock');
  if (opts.daemon) {
    server = net.createServer((c) => clients.push(c));
    await new Promise<void>((r) => server!.listen(sock, () => r()));
  }
  const wp = stubWpctl();
  const s = await launchShell({ home, env: { WOS_KEYS_SOCKET: sock, PATH: `${wp.dir}:${process.env.PATH}` } });
  await openSeeded(s, 'school', ['school']);
  await until<string>(() => s.app.evaluate((_e: Any, id: string) => (globalThis as Any).__wos.views.contentsOf(id)?.getURL() ?? '', VIEW), (u) => u.endsWith('/a'), 'School page');
  // The page keeps its own log of the keys it saw; it has keyboard focus.
  await inView(s, VIEW, "window.__keys = []; addEventListener('keydown', (e) => __keys.push(e.key)); addEventListener('keyup', (e) => __keys.push(e.key)); 1");
  await s.app.evaluate((_e: Any, id: string) => (globalThis as Any).__wos.views.contentsOf(id).focus(), VIEW);
  if (opts.daemon) await until(async () => clients.length, (n) => n > 0, 'feed connection');
  return { s, log: wp.log };
}

const send = (...events: object[]) => {
  for (const c of clients) c.write(events.map((e) => `${JSON.stringify(e)}\n`).join(''));
};
const down = (token: string) => ({ kind: 'down', token });
const up = (token: string) => ({ kind: 'up', token });
const atHome = (s: Shell) => until<number>(() => s.ui.locator('[data-testid="home"]').count(), (n) => n > 0, 'Home');

it('Ctrl+Win from the daemon goes Home with a web view focused, and raises the shell', async () => {
  const { s } = await start({ daemon: true });
  shell = s;
  send(down('Control'), down('Super'), up('Super'), up('Control'));
  await atHome(s);
  expect(await s.app.evaluate(() => (globalThis as Any).__wos.raiseCount)).toBe(1);
});

it('Win+S from the daemon toggles the music overlay', async () => {
  const { s } = await start({ daemon: true });
  shell = s;
  send(down('Super'), down('KeyS'), up('KeyS'), up('Super'));
  const o = await overlayPage(s);
  await until(() => o.locator('[data-testid="music-overlay"]').getAttribute('data-visible'), (v) => v === 'true', 'music shown');
});

it('Win+Ctrl+scroll sets the system volume through wpctl', async () => {
  const { s, log } = await start({ daemon: true });
  shell = s;
  // The shell picked up the real level (40) from the poll.
  await until(async () => (existsSync(log) ? readFileSync(log, 'utf8') : ''), (t) => t.includes('get-volume'), 'first volume read');
  await until(() => s.ui.evaluate(() => JSON.parse(localStorage.getItem('wos.shell') ?? '{}').state?.volume), (v) => v === 40, 'volume 40');
  send(down('Super'), down('Control'), { kind: 'wheel', deltaY: -100 });
  await until(async () => readFileSync(log, 'utf8'), (t) => t.includes('set-volume @DEFAULT_AUDIO_SINK@ 0.45'), 'wpctl set-volume 0.45');
  send(up('Control'), up('Super'));
});

it("Ctrl+wheel over a page doesn't zoom it while Win is held", async () => {
  const { s } = await start({ daemon: true });
  shell = s;
  send(down('Super'));
  await new Promise((r) => setTimeout(r, 200));
  const zoom = await s.app.evaluate(async (_e: Any, id: string) => {
    const wc = (globalThis as Any).__wos.views.contentsOf(id);
    for (let i = 0; i < 3; i++) wc.sendInputEvent({ type: 'mouseWheel', x: 50, y: 50, deltaX: 0, deltaY: 120, wheelTicksY: 1, canScroll: true, modifiers: ['control'] });
    await new Promise((r) => setTimeout(r, 500));
    return wc.getZoomLevel();
  }, VIEW);
  expect(zoom).toBe(0);
  send(up('Super'));
});

it('Ctrl+wheel over a page zooms it like a browser when Win is up', async () => {
  const { s } = await start({ daemon: true });
  shell = s;
  const zoom = await s.app.evaluate(async (_e: Any, id: string) => {
    const wc = (globalThis as Any).__wos.views.contentsOf(id);
    wc.sendInputEvent({ type: 'mouseWheel', x: 50, y: 50, deltaX: 0, deltaY: 120, wheelTicksY: 1, canScroll: true, modifiers: ['control'] });
    await new Promise((r) => setTimeout(r, 500));
    return wc.getZoomLevel();
  }, VIEW);
  expect(zoom).toBeGreaterThan(0);
});

it('after a UI reload the shell still knows the daemon is up, and leaves Win keys to it', async () => {
  const { s } = await start({ daemon: true }); // start() reloads the UI once the daemon is connected
  shell = s;
  await s.ui.reload();
  await s.ui.waitForSelector('[data-testid="shell"]');
  await s.ui.locator('nav[aria-label="Open workspaces"] button[aria-label="School"]').click();
  await new Promise((r) => setTimeout(r, 300));
  await s.ui.keyboard.down('Control');
  await s.ui.keyboard.down('Meta');
  await s.ui.keyboard.up('Meta');
  await s.ui.keyboard.up('Control');
  await new Promise((r) => setTimeout(r, 300));
  expect(await s.ui.locator('[data-testid="home"]').count()).toBe(0);
});

it('without the daemon, Ctrl+Win in a page still goes Home, and the page never sees Win', async () => {
  const { s } = await start({ daemon: false });
  shell = s;
  // Like a real keyboard, each key goes to whatever has focus (the page first).
  await s.app.evaluate(async ({ webContents }: Any) => {
    const key = async (type: string, keyCode: string, modifiers: string[]) => {
      webContents.getFocusedWebContents()?.sendInputEvent({ type, keyCode, modifiers });
      await new Promise((r) => setTimeout(r, 50));
    };
    await key('keyDown', 'Control', ['control']);
    await key('keyDown', 'Meta', ['control', 'meta']);
    await key('keyUp', 'Meta', ['control']);
    await key('keyUp', 'Control', []);
  });
  await atHome(s);
  const keys: string[] = await s.app.evaluate((_e: Any, id: string) => (globalThis as Any).__wos.views.contentsOf(id)?.executeJavaScript('window.__keys') ?? [], VIEW);
  expect(keys).not.toContain('Meta');
});
