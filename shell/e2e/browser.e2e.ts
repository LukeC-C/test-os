// Page policies against fixture pages: new tabs, pop-ups, downloads, the user agent, permissions.
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { startFixture, type Fixture } from './fixtures/server';
import { inView, launchShell, openSeeded, overlayPage, switchWorkspace, tempHome, until, type Shell } from './launch';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
let fx: Fixture;
let shell: Shell | null = null;
beforeAll(async () => {
  fx = await startFixture();
});
afterAll(() => fx.close());
afterEach(async () => {
  await shell?.close();
  shell = null;
});

/** School's browser pane and Work's browser tab both open the fixture's links page. */
function fixtureHome(): string {
  const home = tempHome();
  const links = `${fx.url}/links`;
  const local = {
    workspaces: {
      school: { layout: { children: [{ id: 'main', children: [{ id: 'work', children: [{ id: 'browser', url: links }] }] }] } },
      work: { layout: { children: [{ id: 'right', children: [{ id: 'workTabs', url: links }] }] } },
    },
  };
  writeFileSync(path.join(home, '.config', 'workspace-os', 'local.json'), JSON.stringify(local));
  return home;
}

const views = (s: Shell): Promise<{ id: string; url: string; drawn: boolean }[]> => s.app.evaluate(() => (globalThis as Any).__wos.views.list());
const loaded = (s: Shell, id: string) => until(() => views(s), (vs) => vs.some((v) => v.id === id && v.url.endsWith('/links')), `${id} loaded`);

async function school(): Promise<Shell> {
  const s = await launchShell({ home: fixtureHome(), args: ['--use-fake-device-for-media-stream'] });
  await openSeeded(s, 'school', ['school', 'work']);
  await loaded(s, 'school:browser:t1');
  return s;
}

it('a target=_blank link opens a new tab in the pane', async () => {
  shell = await school();
  await inView(shell, 'school:browser:t1', "document.getElementById('blank').click(); 1");
  await until(() => views(shell!), (vs) => vs.some((v) => v.id === 'school:browser:t2' && v.url.endsWith('/b')), 'new in-pane tab');
});

it('a sized window.open is a real pop-up in the same Workspace session', async () => {
  shell = await school();
  await inView(shell, 'school:browser:t1', "window.open('/b', 'x', 'width=400,height=500'); 1");
  const same = await until(
    () =>
      shell!.app.evaluate(({ BrowserWindow, session }: Any) => {
        const w = BrowserWindow.getAllWindows().find((x: Any) => x.webContents.getURL().endsWith('/b'));
        return w ? w.webContents.session === session.fromPartition('persist:ws-school') : null;
      }),
    (v) => v !== null,
    'pop-up window',
  );
  expect(same).toBe(true);
});

it("downloads land in ~/Downloads, and Work's in ~/Downloads/Work", async () => {
  shell = await school();
  await inView(shell, 'school:browser:t1', "document.getElementById('dl').click(); 1");
  await until(async () => existsSync(path.join(shell!.home, 'Downloads', 'file.txt')), Boolean, 'School download');
  expect(await (await overlayPage(shell)).getByText('Downloaded file.txt').count()).toBeGreaterThan(0);

  await switchWorkspace(shell, 'Work');
  await loaded(shell, 'work:workTabs');
  await inView(shell, 'work:workTabs', "document.getElementById('dl').click(); 1");
  await until(async () => existsSync(path.join(shell!.home, 'Downloads', 'Work', 'file.txt')), Boolean, 'Work download');
});

it('pages see an ordinary Chrome user agent', async () => {
  shell = await school();
  const ua: string = await inView(shell, 'school:browser:t1', 'navigator.userAgent');
  expect(ua).toContain('Chrome/');
  expect(ua).not.toContain('Electron/');
  expect(ua).not.toMatch(/workspace-os/i);
});

it('camera and mic are asked in a shell prompt', async () => {
  shell = await school();
  const asked = inView(shell, 'school:browser:t1', 'navigator.mediaDevices.getUserMedia({ video: true }).then(() => "ok", (e) => e.name)');
  const o = await overlayPage(shell);
  await o.getByText(`${fx.url} wants to use your camera and microphone`).waitFor();
  await o.getByRole('button', { name: 'Block' }).click();
  expect(await asked).toBe('NotAllowedError');
});

it('a remembered Block says so, and Ask next time brings the prompt back', async () => {
  shell = await school();
  const ask = () => inView(shell!, 'school:browser:t1', 'navigator.mediaDevices.getUserMedia({ video: true }).then(() => "ok", (e) => e.name)');
  const o = await overlayPage(shell);
  const first = ask();
  await o.getByText(`${fx.url} wants to use your camera and microphone`).waitFor();
  await o.getByRole('button', { name: 'Block' }).click();
  expect(await first).toBe('NotAllowedError');
  expect(await ask()).toBe('NotAllowedError');
  await o.getByText(`Blocked your camera and microphone for ${fx.url}`).waitFor();
  await o.getByRole('button', { name: 'Ask next time' }).click();
  const third = ask();
  await o.getByText(`${fx.url} wants to use your camera and microphone`).waitFor();
  await o.getByRole('button', { name: 'Allow' }).click();
  expect(await third).toBe('ok');
});

it('screen share works once allowed for the site (best effort for calls)', async () => {
  shell = await school();
  const tracks = inView(shell, 'school:browser:t1', 'navigator.mediaDevices.getDisplayMedia({ video: true }).then((s) => s.getVideoTracks().length, (e) => e.name)');
  const o = await overlayPage(shell);
  await o.getByText(`${fx.url} wants to use your screen`).waitFor();
  await o.getByRole('button', { name: 'Allow' }).click();
  expect(await tracks).toBe(1);
});

it('Ctrl+L in a page focuses the address bar, and the page never sees it', async () => {
  shell = await school();
  await inView(shell, 'school:browser:t1', "window.__keys = []; addEventListener('keydown', (e) => window.__keys.push(e.key)); 1");
  await shell.app.evaluate((_e: Any, id: string) => {
    const wc = (globalThis as Any).__wos.views.contentsOf(id);
    wc.focus();
    wc.sendInputEvent({ type: 'keyDown', keyCode: 'L', modifiers: ['control'] });
    wc.sendInputEvent({ type: 'keyUp', keyCode: 'L', modifiers: ['control'] });
  }, 'school:browser:t1');
  await until(() => shell!.ui.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? null), (v) => v === 'Address', 'address focus');
  expect(await inView(shell, 'school:browser:t1', 'window.__keys')).not.toContain('l');
});

it('find in page steps through the matches', async () => {
  shell = await school();
  const ordinals: number[] = await shell.app.evaluate(async (_e: Any, id: string) => {
    const w = (globalThis as Any).__wos.views;
    const wc = w.contentsOf(id);
    const step = () =>
      new Promise<number>((resolve) => {
        const on = (_ev: unknown, r: Any) => {
          if (!r.finalUpdate) return;
          wc.off('found-in-page', on);
          resolve(r.activeMatchOrdinal);
        };
        wc.on('found-in-page', on);
        w.nav(id, { type: 'find', text: 'n', forward: true });
      });
    return [await step(), await step(), await step()];
  }, 'school:browser:t1');
  expect(ordinals).toEqual([1, 2, 3]);
});
