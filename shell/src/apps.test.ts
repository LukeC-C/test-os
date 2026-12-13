import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { iconUrl, listApps, resolveIcon } from './apps';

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
