import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { iconUrl, launchApp, listApps, resolveIcon } from './apps';

const entry = (name: string, extra = '') => `[Desktop Entry]\nType=Application\nName=${name}\nExec=${name.toLowerCase()}\n${extra}`;
function share(files: Record<string, string>): string {
  const root = mkdtempSync(path.join(tmpdir(), 'wos-share-'));
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    writeFileSync(path.join(root, rel), text);
  }
  return root;
}

it('lists every app once, the first data dir winning, sorted by name', () => {
  const user = share({ 'applications/zed.desktop': entry('Zed'), 'applications/vlc.desktop': entry('My VLC') });
  const system = share({
    'applications/vlc.desktop': entry('VLC'),
    'applications/kde/okular.desktop': entry('Okular'),
    'applications/hidden.desktop': entry('Hidden', 'NoDisplay=true\n'),
    'applications/readme.txt': 'not an app',
  });
  const apps = listApps([path.join(user, 'applications'), path.join(system, 'applications'), '/no/such/dir']);
  expect(apps.map((a) => [a.id, a.name])).toEqual([
    ['vlc', 'My VLC'],
    ['kde-okular', 'Okular'],
    ['zed', 'Zed'],
  ]);
});

it('finds the largest hicolor icon, then scalable, then pixmaps', () => {
  const a = share({ 'icons/hicolor/48x48/apps/vlc.png': '', 'icons/hicolor/128x128/apps/vlc.png': '' });
  const b = share({ 'icons/hicolor/scalable/apps/okular.svg': '', 'pixmaps/zed.png': '' });
  expect(resolveIcon('vlc', [a, b])).toBe(iconUrl(path.join(a, 'icons/hicolor/128x128/apps/vlc.png')));
  expect(resolveIcon('okular', [a, b])).toBe(iconUrl(path.join(b, 'icons/hicolor/scalable/apps/okular.svg')));
  expect(resolveIcon('zed', [a, b])).toBe(iconUrl(path.join(b, 'pixmaps/zed.png')));
  expect(resolveIcon('missing', [a, b])).toBeNull();
});

it('takes an absolute icon path as it is, if it exists', () => {
  const a = share({ 'pixmaps/abs.png': '' });
  expect(resolveIcon(path.join(a, 'pixmaps/abs.png'), [])).toBe(iconUrl(path.join(a, 'pixmaps/abs.png')));
  expect(resolveIcon('/no/such/icon.png', [])).toBeNull();
});

it('lists apps with their icons resolved', () => {
  const root = share({ 'applications/vlc.desktop': entry('VLC', 'Icon=vlc\n'), 'icons/hicolor/64x64/apps/vlc.png': '' });
  expect(listApps([path.join(root, 'applications')], [root])[0].icon).toBe(iconUrl(path.join(root, 'icons/hicolor/64x64/apps/vlc.png')));
});

describe('launchApp', () => {
  const known = () => [{ id: 'vlc', name: 'VLC', icon: null, wmClass: null }, { id: 'discord', name: 'Discord', icon: null, wmClass: null }];
  function fakeSpawn() {
    const calls: string[][] = [];
    const run = ((cmd: string, args: string[]) => {
      calls.push([cmd, ...args]);
      return { on() {}, unref() {} };
    }) as unknown as typeof import('node:child_process').spawn;
    return { calls, run };
  }

  it('starts a listed app through kstart', () => {
    const { calls, run } = fakeSpawn();
    expect(launchApp('vlc', known, run)).toBe(true);
    expect(calls).toEqual([['kstart', '--application', 'vlc']]);
  });

  it('ignores ids it never listed and apps a lock shuts (design §6.8: they won\'t launch)', () => {
    const { calls, run } = fakeSpawn();
    expect(launchApp('rm -rf', known, run)).toBe(false);
    expect(launchApp('discord', known, run, (id) => id === 'discord')).toBe(false);
    expect(calls).toEqual([]);
  });
});
