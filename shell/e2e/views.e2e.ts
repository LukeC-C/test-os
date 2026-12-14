// Real web views: placement, per-Workspace sessions, closing, restart, and the shell origin guard.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { startFixture, type Fixture } from './fixtures/server';
import { launchShell, tempHome, type Shell } from './launch';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
interface ViewInfo { id: string; visible: boolean; bounds: { x: number; y: number; width: number; height: number }; partition: string; url: string }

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

const until = async <T>(fn: () => Promise<T>, ok: (v: T) => boolean, what: string, ms = 10_000): Promise<T> => {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn();
    if (ok(v)) return v;
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}: ${JSON.stringify(v)}`);
    await new Promise((r) => setTimeout(r, 100));
  }
};

/** A home whose local.json points School's and Design's browser panes at the fixture. */
function fixtureHome(): string {
  const home = tempHome();
  const local = {
    workspaces: {
      school: { layout: { children: [{ id: 'main', children: [{ id: 'work', children: [{ id: 'browser', url: `${fx.url}/a` }] }] }] } },
      design: { layout: { children: [{ id: 'right', children: [{ id: 'browser', url: `${fx.url}/b` }] }] } },
    },
  };
  writeFileSync(path.join(home, '.config', 'workspace-os', 'local.json'), JSON.stringify(local));
  return home;
}

/** School and Design already open and signed in, with one School browser tab. */
async function seed(s: Shell): Promise<void> {
  const state = {
    open: ['school', 'design'],
    lastUsed: 'school',
    tabs: { school: [{ id: 'tb1', kind: 'browser', title: 'Fixture tab', params: { url: `${fx.url}/c` } }] },
    activeTab: {},
    volume: 50,
    prereqPassed: ['school', 'design'],
  };
  await s.ui.evaluate((st: unknown) => localStorage.setItem('wos.shell', JSON.stringify({ state: st, version: 0 })), state);
  await s.ui.reload();
  await s.ui.waitForSelector('[data-testid="shell"]');
}

const views = (s: Shell): Promise<ViewInfo[]> => s.app.evaluate(() => (globalThis as Any).__wos.views.list());
const view = async (s: Shell, id: string) => (await views(s)).find((v) => v.id === id);
const shownView = async (s: Shell, id: string): Promise<ViewInfo> =>
  (await until(() => view(s, id), (v) => !!v?.visible, `${id} visible`))!;
const cookies = (s: Shell, ws: string): Promise<{ name: string }[]> =>
  s.app.evaluate(({ session }: Any, p: string) => session.fromPartition(p).cookies.get({}), `persist:ws-${ws}`);
const openFromHome = (s: Shell, name: string) => s.ui.locator(`nav[aria-label="Open workspaces"] button[aria-label="${name}"]`).click();
const goHome = async (s: Shell) => {
  await s.ui.keyboard.down('Control');
  await s.ui.keyboard.down('Meta');
  await s.ui.keyboard.up('Meta');
  await s.ui.keyboard.up('Control');
};

it("places School's view over its pane, in School's own session, and hides it for Design", async () => {
  shell = await launchShell({ home: fixtureHome() });
  await seed(shell);
  await openFromHome(shell, 'School');
  const v = await shownView(shell, 'school:browser:t1');
  expect(v.partition).toBe('persist:ws-school');
  const slot = await shell.ui.evaluate(() => {
    const r = document.querySelector('.pane[data-pane-id="browser"] .web-pane')!.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
  for (const k of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(v.bounds[k] - slot[k])).toBeLessThanOrEqual(1);

  await until(() => cookies(shell!, 'school'), (c) => c.some((x) => x.name === 'k'), 'School cookie');
  expect(await cookies(shell, 'design')).toEqual([]);

  await goHome(shell);
  await openFromHome(shell, 'Design');
  await shownView(shell, 'design:browser:t1');
  expect((await view(shell, 'school:browser:t1'))?.visible).toBe(false);
});

it('right-clicking a link in a web view opens a menu for it', async () => {
  shell = await launchShell({ home: fixtureHome() });
  await seed(shell);
  await openFromHome(shell, 'School');
  await shownView(shell, 'school:browser:t1');
  const labels = await shell.app.evaluate(({ Menu }: Any, id: string) => {
    const wc = (globalThis as Any).__wos.views.contentsOf(id);
    let got: string[] | null = null;
    const popup = Menu.prototype.popup;
    Menu.prototype.popup = function (this: Any) {
      got = this.items.map((i: Any) => i.label);
    };
    const editFlags = { canUndo: false, canRedo: false, canCut: false, canCopy: false, canPaste: false, canSelectAll: false };
    wc.emit('context-menu', { preventDefault() {} }, { x: 1, y: 1, linkURL: 'https://example.com/x', srcURL: '', mediaType: 'none', selectionText: '', isEditable: false, editFlags });
    Menu.prototype.popup = popup;
    return got;
  }, 'school:browser:t1');
  expect(labels).toContain('Copy link address');
});

it('closing a browser tab leaves no view behind and keeps the session', async () => {
  shell = await launchShell({ home: fixtureHome() });
  await seed(shell);
  await openFromHome(shell, 'School');
  await until(() => cookies(shell!, 'school'), (c) => c.some((x) => x.name === 'k'), 'School cookie');
  await shell.ui.getByRole('tab', { name: 'Fixture tab' }).click();
  await shownView(shell, 'school:tab:tb1');
  await shell.ui.getByRole('button', { name: 'Close Fixture tab' }).click();
  await until(() => views(shell!), (vs) => !vs.some((x) => x.id === 'school:tab:tb1'), 'tab view closed');
  expect((await cookies(shell, 'school')).some((x) => x.name === 'k')).toBe(true);
});

it('keeps sign-ins and the last URL across a restart', async () => {
  const home = fixtureHome();
  shell = await launchShell({ home });
  await seed(shell);
  await openFromHome(shell, 'School');
  await shownView(shell, 'school:browser:t1');
  await until(() => cookies(shell!, 'school'), (c) => c.some((x) => x.name === 'k'), 'School cookie');
  await shell.app.evaluate((_e: Any, url: string) => (globalThis as Any).__wos.views.nav('school:browser:t1', { type: 'go', url }), `${fx.url}/later`);
  await until(
    (): Promise<string> => shell!.ui.evaluate(() => localStorage.getItem('wos.web') ?? ''),
    (s) => s.includes('/later'),
    'last URL saved',
  );
  await shell.close();

  shell = await launchShell({ home });
  expect((await cookies(shell, 'school')).some((x) => x.name === 'k')).toBe(true);
  await openFromHome(shell, 'School');
  await until(() => view(shell!, 'school:browser:t1'), (v) => !!v?.url.endsWith('/later'), 'reopened at the last URL');
});

it('a web view never loads the shell origin and has no bridge', async () => {
  shell = await launchShell({ home: fixtureHome() });
  await seed(shell);
  await openFromHome(shell, 'School');
  await until(() => view(shell!, 'school:browser:t1'), (v) => !!v?.url.endsWith('/a'), 'fixture page loaded');
  const probe = (code: string) =>
    shell!.app.evaluate((_e: Any, c: string) => (globalThis as Any).__wos.views.contentsOf('school:browser:t1').executeJavaScript(c), code);
  expect(await probe('typeof window.wos')).toBe('undefined');

  await shell.app.evaluate(() => (globalThis as Any).__wos.views.nav('school:browser:t1', { type: 'go', url: 'app://shell/index.html' }));
  await probe("location.href = 'app://shell/index.html'; 1");
  await new Promise((r) => setTimeout(r, 1000));
  const v = await view(shell, 'school:browser:t1');
  expect(v?.url.startsWith('app:')).toBe(false);
  expect(await probe('typeof window.wos')).toBe('undefined');
});

it('a reload of the shell UI leaves no view drawn over it', async () => {
  shell = await launchShell({ home: fixtureHome() });
  await seed(shell);
  await openFromHome(shell, 'School');
  await shownView(shell, 'school:browser:t1');
  await shell.ui.reload();
  await shell.ui.waitForSelector('[data-testid="shell"]');
  await until(() => views(shell!), (vs) => vs.every((v) => !v.visible), 'every view hidden');
});
