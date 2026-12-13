import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { isLockedSet, lockApplier, lockScript } from './kwinLocks';

interface Win {
  normalWindow: boolean;
  resourceClass: string;
  desktopFileName: string;
  minimized: boolean;
  skipSwitcher: boolean;
  skipTaskbar: boolean;
}
const win = (resourceClass: string, desktopFileName: string, extra: Partial<Win> = {}): Win => ({
  normalWindow: true, resourceClass, desktopFileName, minimized: false, skipSwitcher: false, skipTaskbar: false, ...extra,
});
const hidden = { minimized: true, skipSwitcher: true, skipTaskbar: true };
const shown = { minimized: false, skipSwitcher: false, skipTaskbar: false };

/** A KWin 6 `workspace` stand-in: a window list and the two signals the script listens to. */
function fakeWorkspace(windows: Win[]) {
  const signal = () => {
    const handlers: ((w: Win) => void)[] = [];
    return { connect: (h: (w: Win) => void) => void handlers.push(h), emit: (w: Win) => handlers.forEach((h) => h(w)) };
  };
  return { windowList: () => windows, windowAdded: signal(), windowActivated: signal() };
}
const run = (script: string, workspace: ReturnType<typeof fakeWorkspace>) => vm.runInNewContext(script, { workspace });

const NONE = { desktop: [], wmClass: [] };
const SCHOOL_IN = { desktop: ['discord'], wmClass: ['wos-chrome-work', 'wos-chrome-personal', 'Discord'] };

describe('lockScript', () => {
  it('hides the windows of locked apps and leaves the rest', () => {
    const discord = win('discord', 'discord');
    const konsole = win('konsole', 'org.kde.konsole');
    const shell = win('workspace-os', '');
    run(lockScript(SCHOOL_IN, NONE), fakeWorkspace([discord, konsole, shell]));
    expect(discord).toMatchObject(hidden);
    expect(konsole).toMatchObject(shown);
    expect(shell).toMatchObject(shown);
  });

  it("matches a window by its class too, whatever the class's case, and a Workspace's Chrome", () => {
    const byClass = win('discord', ''); // no desktop file name: only the class says what it is
    const chrome = win('wos-chrome-personal', '');
    const schoolChrome = win('wos-chrome-school', '');
    run(lockScript(SCHOOL_IN, NONE), fakeWorkspace([byClass, chrome, schoolChrome]));
    expect(byClass).toMatchObject(hidden);
    expect(chrome).toMatchObject(hidden);
    expect(schoolChrome).toMatchObject(shown);
  });

  it('brings back what the last lock hid once it ends, but not windows the owner minimized', () => {
    const discord = win('discord', 'discord', hidden);
    const ownMinimized = win('wos-chrome-work', '', { minimized: true });
    run(lockScript(NONE, SCHOOL_IN), fakeWorkspace([discord, ownMinimized]));
    expect(discord).toMatchObject(shown);
    expect(ownMinimized).toMatchObject({ minimized: true, skipSwitcher: false });
  });

  it('hides a locked app that opens or comes forward later', () => {
    const ws = fakeWorkspace([]);
    run(lockScript(SCHOOL_IN, NONE), ws);
    const added = win('discord', 'discord');
    ws.windowAdded.emit(added);
    expect(added).toMatchObject(hidden);
    const activated = win('discord', 'discord');
    ws.windowActivated.emit(activated);
    expect(activated).toMatchObject(hidden);
  });

  it("never touches Plasma's popups or the shell, even when the set names them", () => {
    const popup = win('plasmashell', 'org.kde.plasmashell', { normalWindow: false, skipSwitcher: true });
    const shell = win('workspace-os', 'workspace-os');
    const named = { desktop: ['org.kde.plasmashell', 'workspace-os'], wmClass: ['plasmashell', 'workspace-os'] };
    const ws = fakeWorkspace([popup, shell]);
    run(lockScript(named, NONE), ws);
    run(lockScript(NONE, named), ws);
    ws.windowActivated.emit(shell);
    expect(popup).toMatchObject({ normalWindow: false, minimized: false, skipSwitcher: true, skipTaskbar: false });
    expect(shell).toMatchObject(shown);
  });
});

describe('lockApplier', () => {
  const kwin = (...rest: string[]) => ['--user', 'call', 'org.kde.KWin', ...rest];
  function setup(fail?: string) {
    const dir = mkdtempSync(path.join(tmpdir(), 'wos-run-'));
    const calls: string[][] = [];
    let id = 6;
    const runner = async (args: string[]) => {
      calls.push(args);
      if (fail && args.includes(fail)) throw new Error('busctl failed');
      return args.includes('loadScript') ? `i ${++id}\n` : '';
    };
    const known = { desktop: ['discord', 'org.kde.konsole'], wmClass: ['wos-chrome-school', 'discord'] };
    const apply = lockApplier({ run: runner, dir, known: () => known });
    const script = () => readFileSync(path.join(dir, 'wos-locks.js'), 'utf8');
    return { dir, calls, apply, script, known };
  }

  it('swaps the KWin script: unload the old one, load the new one, run it', async () => {
    const { dir, calls, apply } = setup();
    await apply(SCHOOL_IN);
    expect(calls).toEqual([
      kwin('/Scripting', 'org.kde.kwin.Scripting', 'unloadScript', 's', 'wos-locks'),
      kwin('/Scripting', 'org.kde.kwin.Scripting', 'loadScript', 'ss', path.join(dir, 'wos-locks.js'), 'wos-locks'),
      kwin('/Scripting/Script7', 'org.kde.kwin.Script', 'run'),
    ]);
  });

  it('first restores everything it might have hidden before, then restores what the last set hid', async () => {
    const { apply, script, known } = setup();
    await apply(SCHOOL_IN);
    expect(script()).toBe(lockScript(SCHOOL_IN, known));
    await apply(NONE);
    expect(script()).toBe(lockScript(NONE, SCHOOL_IN));
  });

  it('applies one set at a time, in order', async () => {
    const { calls, apply, script } = setup();
    await Promise.all([apply(SCHOOL_IN), apply(NONE)]);
    expect(calls.map((c) => c.at(-1) === 'run' ? c[3] : c[5])).toEqual(['unloadScript', 'loadScript', '/Scripting/Script7', 'unloadScript', 'loadScript', '/Scripting/Script8']);
    expect(script()).toBe(lockScript(NONE, SCHOOL_IN));
  });

  it("keeps the last set that worked when KWin can't be reached", async () => {
    const { apply, script, known } = setup('loadScript');
    await expect(apply(SCHOOL_IN)).rejects.toThrow('busctl failed');
    await expect(apply(NONE)).rejects.toThrow();
    expect(script()).toBe(lockScript(NONE, known));
  });
});

it('takes only a well-formed set from the UI', () => {
  expect(isLockedSet({ desktop: ['discord'], wmClass: [] })).toBe(true);
  for (const bad of [null, {}, { desktop: 'discord', wmClass: [] }, { desktop: [1], wmClass: [] }, { desktop: [], wmClass: [null] }]) {
    expect(isLockedSet(bad)).toBe(false);
  }
});
