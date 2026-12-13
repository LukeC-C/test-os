// Background views sleep (design §7.4): a hidden view is closed after sleepAfterMin, unless it's exempt,
// and comes back where it was when it's shown again.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { startFixture, type Fixture } from './fixtures/server';
import { inView, launchShell, openSeeded, switchWorkspace, tempHome, until, type Shell } from './launch';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
interface Info { id: string; url: string; asleep: boolean }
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

const views = (s: Shell): Promise<Info[]> => s.app.evaluate(() => (globalThis as Any).__wos.views.list());
const find = async (s: Shell, id: string) => (await views(s)).find((v) => v.id === id);
const contentsId = (s: Shell, id: string): Promise<number | null> =>
  s.app.evaluate((_e: Any, id: string) => (globalThis as Any).__wos.views.contentsOf(id)?.id ?? null, id);

it("a hidden view sleeps after the timeout, a kept-awake one doesn't, and it wakes where it was", async () => {
  const home = tempHome();
  const local = {
    system: { sleepAfterMin: 1 },
    workspaces: {
      school: { layout: { children: [{ id: 'main', children: [{ id: 'work', children: [{ id: 'browser', url: `${fx.url}/a` }] }] }] } },
      work: { layout: { children: [{ id: 'right', children: [{ id: 'email', url: `${fx.url}/b` }] }] } },
    },
  };
  writeFileSync(path.join(home, '.config', 'workspace-os', 'local.json'), JSON.stringify(local));
  shell = await launchShell({ home });
  await openSeeded(shell, 'school', ['school', 'work', 'design']);
  await until(() => find(shell!, 'school:browser:t1'), (v) => v?.url.endsWith('/a') ?? false, 'School loaded');
  await inView(shell, 'school:browser:t1', "location.href = '/c'; 1");
  await until(() => find(shell!, 'school:browser:t1'), (v) => v?.url.endsWith('/c') ?? false, 'School moved on');
  const before = await contentsId(shell, 'school:browser:t1');

  await switchWorkspace(shell, 'Work');
  await until(() => find(shell!, 'work:email'), (v) => v?.url.endsWith('/b') ?? false, 'Work email loaded');
  await switchWorkspace(shell, 'Design');

  // A minute and a bit later, with plenty of memory.
  await shell.app.evaluate(() => (globalThis as Any).__wos.views.tick(Date.now() + 61_000, false));
  expect(await find(shell, 'school:browser:t1')).toMatchObject({ asleep: true, url: expect.stringMatching(/\/c$/) });
  expect(await find(shell, 'work:email')).toMatchObject({ asleep: false });
  expect(await shell.app.evaluate(({ webContents }: Any, id: number) => webContents.fromId(id) ?? null, before)).toBeNull();

  await switchWorkspace(shell, 'School');
  await until(() => find(shell!, 'school:browser:t1'), (v) => v?.asleep === false && v.url.endsWith('/c'), 'School awake');
  expect(await contentsId(shell, 'school:browser:t1')).not.toBe(before);
  expect(await inView(shell, 'school:browser:t1', 'document.cookie')).toContain('k=1');
  // Its history came back too: Back still goes to /a.
  expect(await shell.app.evaluate((_e: Any, id: string) => (globalThis as Any).__wos.views.contentsOf(id).navigationHistory.canGoBack(), 'school:browser:t1')).toBe(true);
});
