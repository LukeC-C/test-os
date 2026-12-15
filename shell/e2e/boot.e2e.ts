import { consoleErrors, launchShell, type Shell } from './launch';

let shell: Shell;
beforeAll(async () => {
  shell = await launchShell();
});
afterAll(async () => {
  await shell?.close();
});

it('opens one full-screen window titled Workspace OS', async () => {
  const wins = await shell.app.evaluate(({ BaseWindow, screen }: any) => {
    const d = screen.getPrimaryDisplay().bounds;
    return BaseWindow.getAllWindows().map((w: any) => ({
      title: w.getTitle(),
      fullScreen: w.isFullScreen(),
      bounds: w.getBounds(),
      display: d,
    }));
  });
  const main = wins.find((w: any) => w.title === 'Workspace OS');
  expect(main).toBeTruthy();
  expect(main.fullScreen).toBe(true);
  // Xvfb has no window manager, and Chromium's own fullscreen there leaves the window 1px short.
  expect(Math.abs(main.bounds.width - main.display.width)).toBeLessThanOrEqual(1);
  expect(Math.abs(main.bounds.height - main.display.height)).toBeLessThanOrEqual(1);
});

it('shows the shell UI on Home with the clock', async () => {
  await shell.ui.waitForSelector('[data-testid="shell"]');
  await shell.ui.waitForSelector('.clock__time');
});

it('gives the shell UI the wos bridge', async () => {
  const kinds = await shell.ui.evaluate(() => {
    const w = (window as any).wos;
    return w ? [typeof w.views.show, typeof w.config.initial, typeof w.keys.onEvent] : null;
  });
  expect(kinds).toEqual(['function', 'function', 'function']);
});

it('logs no console errors', async () => {
  expect(await consoleErrors(shell)).toEqual([]);
});

it('asks Chromium to use the VM GPU despite its blocklist (risk check 1: VMware SVGA3D drew in software)', async () => {
  const on = await shell.app.evaluate(({ app }: any) => app.commandLine.hasSwitch('ignore-gpu-blocklist'));
  expect(on).toBe(true);
});
