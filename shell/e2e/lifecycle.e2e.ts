// The shell is the desktop (design §6.3): if its window goes away or its page dies, the process exits
// non-zero so the wos-shell systemd service restarts it. A normal quit still exits cleanly.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { startFixture } from './fixtures/server';
import { launchShell, type Shell } from './launch';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

function exitCode(s: Shell, ms = 15_000): Promise<number | null> {
  const proc = s.app.process();
  return new Promise((resolve, reject) => {
    if (proc.exitCode !== null) return resolve(proc.exitCode);
    const t = setTimeout(() => reject(new Error('shell process is still running')), ms);
    proc.once('exit', (code: number | null) => {
      clearTimeout(t);
      resolve(code);
    });
  });
}

it('exits with an error when the shell window is closed (Alt+F4)', async () => {
  const s = await launchShell();
  const exited = exitCode(s);
  await s.app.evaluate(() => (globalThis as Any).__wos.win.close()).catch(() => {});
  expect(await exited).toBe(1);
});

it('exits with an error when the shell UI page crashes', async () => {
  const s = await launchShell();
  const exited = exitCode(s);
  await s.app.evaluate(() => (globalThis as Any).__wos.ui.webContents.forcefullyCrashRenderer()).catch(() => {});
  expect(await exited).toBe(1);
});

it('exits cleanly on a normal quit', async () => {
  const s = await launchShell();
  const exited = exitCode(s);
  await s.close();
  expect(await exited).toBe(0);
});

it('the shell UI never leaves its own page (a link or file dropped on it)', async () => {
  const fx = await startFixture();
  const s = await launchShell();
  try {
    const before: string = await s.app.evaluate(() => (globalThis as Any).__wos.ui.webContents.getURL());
    // A drop on the shell UI is a navigation the page starts itself, like this one.
    const file = path.join(s.home, 'dropped.html');
    writeFileSync(file, '<p>dropped</p>');
    for (const url of [fx.url, pathToFileURL(file).href]) {
      await s.ui.evaluate((u: string) => void (location.href = u), url).catch(() => {});
      await new Promise((r) => setTimeout(r, 1500));
      expect(await s.app.evaluate(() => (globalThis as Any).__wos.ui.webContents.getURL())).toBe(before);
    }
    expect(await s.ui.locator('[data-testid="shell"]').count()).toBe(1);
  } finally {
    await s.close();
    fx.close();
  }
});
