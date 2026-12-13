// The overlay window, freeze-to-snapshot for modal states, display size changes and the UI scale.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { startFixture, type Fixture } from './fixtures/server';
import { launchShell, overlayPage, tempHome, type Shell } from './launch';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
interface Box { x: number; y: number; width: number; height: number }
interface ViewInfo { id: string; visible: boolean; drawn: boolean; bounds: Box; url: string }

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

function fixtureHome(system: Record<string, unknown> = {}): string {
  const home = tempHome();
  const local = {
    system,
    workspaces: {
      school: { layout: { children: [{ id: 'main', children: [{ id: 'work', children: [{ id: 'browser', url: `${fx.url}/a` }] }] }] } },
    },
  };
  writeFileSync(path.join(home, '.config', 'workspace-os', 'local.json'), JSON.stringify(local));
  return home;
}

async function openSchool(s: Shell): Promise<void> {
  const state = { open: ['school'], lastUsed: 'school', tabs: {}, activeTab: {}, volume: 50, prereqPassed: ['school'] };
  await s.ui.evaluate((st: unknown) => localStorage.setItem('wos.shell', JSON.stringify({ state: st, version: 0 })), state);
  await s.ui.reload();
  await s.ui.waitForSelector('[data-testid="shell"]');
  await s.ui.locator('nav[aria-label="Open workspaces"] button[aria-label="School"]').click();
}

const views = (s: Shell): Promise<ViewInfo[]> => s.app.evaluate(() => (globalThis as Any).__wos.views.list());
const schoolView = async (s: Shell) => (await views(s)).find((v) => v.id === 'school:browser:t1');
const slot = (s: Shell): Promise<Box> =>
  s.ui.evaluate(() => {
    const r = document.querySelector('.pane[data-pane-id="browser"] .web-pane')!.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
const near = (a: Box, b: Box, scale = 1) =>
  (['x', 'y', 'width', 'height'] as const).every((k) => Math.abs(a[k] - b[k] * scale) <= 1);
const overlay = (s: Shell): Promise<{ count: number; onTop: boolean; bounds: Box; shape: Box[] | null }> =>
  s.app.evaluate(({ BaseWindow, screen }: Any) => {
    const wins = BaseWindow.getAllWindows().filter((w: Any) => w.getTitle() === 'wos-overlay');
    const w = wins[0];
    return {
      count: wins.length,
      onTop: w?.isAlwaysOnTop() ?? false,
      bounds: w?.getBounds(),
      display: screen.getPrimaryDisplay().bounds,
      shape: (globalThis as Any).__wos.overlayShapes.at(-1) ?? null,
    };
  });
const display = (s: Shell): Promise<Box> => s.app.evaluate(({ screen }: Any) => screen.getPrimaryDisplay().bounds);

it('opens one always-on-top overlay window that takes no input until something shows', async () => {
  shell = await launchShell();
  const o = await until(() => overlay(shell!), (v) => v.count === 1, 'overlay window');
  expect(o.onTop).toBe(true);
  expect(near(o.bounds, await display(shell))).toBe(true); // ±1 px: Xvfb without a window manager
  expect(o.shape).toEqual([]);
});

it('the overlay still draws after the shell UI reloads', async () => {
  shell = await launchShell();
  await overlayPage(shell);
  await shell.ui.reload();
  await shell.ui.waitForSelector('[data-testid="shell"]');
  const o = await overlayPage(shell);
  expect(await o.locator('.toasts').count()).toBe(1);
  expect((await overlay(shell)).count).toBe(1);
});

it('music shows as one input region at the bottom right', async () => {
  shell = await launchShell();
  await until(() => overlay(shell!), (v) => v.count === 1, 'overlay window');
  await shell.ui.keyboard.down('Meta');
  await shell.ui.keyboard.press('s');
  await shell.ui.keyboard.up('Meta');
  const d = await display(shell);
  const o = await until(
    () => overlay(shell!),
    (v) => v.shape?.length === 1 && v.shape[0].x + v.shape[0].width > d.width - 100 && v.shape[0].y + v.shape[0].height > d.height - 100,
    'music region at the bottom right',
  );
  expect(o.shape![0].x).toBeGreaterThan(d.width / 2);
  expect(o.shape![0].y).toBeGreaterThan(d.height / 2);
});

it('the lock menu swaps School’s views for snapshots', async () => {
  shell = await launchShell({ home: fixtureHome() });
  await openSchool(shell);
  await until(() => schoolView(shell!), (v) => !!v?.drawn && v.url.endsWith('/a'), 'School view drawn');
  await shell.ui.getByRole('button', { name: 'Lock menu' }).click();
  await until(() => schoolView(shell!), (v) => v?.drawn === false, 'School view hidden');
  await shell.ui.locator('[data-view-id="school:browser:t1"] img[src^="data:image/png"]').waitFor();
  await shell.ui.keyboard.press('Escape');
  await until(() => schoolView(shell!), (v) => !!v?.drawn, 'School view drawn again');
  expect(await shell.ui.locator('[data-view-id="school:browser:t1"] img').count()).toBe(0);
});

it('views and the overlay follow a display size change (Review Focus 4)', async () => {
  shell = await launchShell({ home: fixtureHome() });
  await openSchool(shell);
  await until(() => schoolView(shell!), (v) => !!v?.drawn, 'School view drawn');
  for (const size of [{ width: 1280, height: 720 }, { width: 1600, height: 900 }]) {
    await shell.app.evaluate((_e: Any, b: Box) => {
      const w = (globalThis as Any).__wos.win;
      w.setFullScreen(false);
      w.setBounds(b);
    }, { x: 0, y: 0, ...size });
    await until(async () => [await schoolView(shell!), await slot(shell!)] as const, ([v, s]) => !!v && near(v.bounds, s) && s.width > 0, `view follows ${size.width}x${size.height}`);
  }
  // The display itself changing: both windows take the display's bounds.
  await shell.app.evaluate(({ screen }: Any) => screen.emit('display-metrics-changed', {}, screen.getPrimaryDisplay(), ['bounds']));
  const d = await display(shell);
  await until(() => overlay(shell!), (o) => near(o.bounds, d), 'overlay matches the display');
  await until(() => shell!.app.evaluate(() => (globalThis as Any).__wos.win.getBounds()), (b: Box) => near(b, d), 'shell window matches the display');
  await until(async () => [await schoolView(shell!), await slot(shell!)] as const, ([v, s]) => !!v && near(v.bounds, s), 'view follows the display');
});

it('scales view bounds by uiScale', async () => {
  shell = await launchShell({ home: fixtureHome({ uiScale: 1.25 }) });
  await openSchool(shell);
  await until(async () => [await schoolView(shell!), await slot(shell!)] as const, ([v, s]) => !!v?.drawn && near(v.bounds, s, 1.25), 'view at 1.25× its slot');
});
