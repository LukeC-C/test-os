import { parseDesktopEntry } from './desktopEntry';

const konsole = `[Desktop Entry]
Type=Application
Name=Konsole
Name[fr]=Konsole FR
Icon=utilities-terminal
Exec=konsole
StartupWMClass=konsole

[Desktop Action new]
Name=New Window
Icon=window-new
Exec=konsole --new-window
`;

it('reads name, icon and window class from the main group', () => {
  expect(parseDesktopEntry(konsole, 'org.kde.konsole')).toEqual({ id: 'org.kde.konsole', name: 'Konsole', icon: 'utilities-terminal', wmClass: 'konsole' });
});

it('ignores action groups', () => {
  const app = parseDesktopEntry(konsole.replace('Name=Konsole\n', '').replace('Icon=utilities-terminal\n', ''), 'x');
  expect(app).toBeNull(); // no Name of its own: the action's Name doesn't count
});

it.each([
  ['NoDisplay=true', 'NoDisplay=true\n'],
  ['Hidden=true', 'Hidden=true\n'],
  ['a link', 'Type=Link\n'],
])('hides %s', (_what, line) => {
  expect(parseDesktopEntry(konsole.replace('Type=Application\n', line.startsWith('Type') ? line : `Type=Application\n${line}`), 'x')).toBeNull();
});

it('needs an Exec line', () => {
  expect(parseDesktopEntry('[Desktop Entry]\nType=Application\nName=X\n', 'x')).toBeNull();
});

it('leaves out what it lacks', () => {
  expect(parseDesktopEntry('[Desktop Entry]\nType=Application\nName=Bare\nExec=bare\n', 'bare')).toEqual({ id: 'bare', name: 'Bare', icon: null, wmClass: null });
});
