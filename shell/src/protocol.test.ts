import path from 'node:path';
import { resolveAppPath } from './protocol';

const ui = '/opt/ui';

it('maps app://shell paths into the UI folder', () => {
  expect(resolveAppPath(ui, 'app://shell/assets/a.js')).toBe(path.join(ui, 'assets/a.js'));
});

it('maps the root to index.html', () => {
  expect(resolveAppPath(ui, 'app://shell/')).toBe(path.join(ui, 'index.html'));
  expect(resolveAppPath(ui, 'app://shell')).toBe(path.join(ui, 'index.html'));
});

it('refuses paths that escape the UI folder', () => {
  expect(resolveAppPath(ui, 'app://shell/../etc/passwd')).toBeNull();
  expect(resolveAppPath(ui, 'app://shell/%2e%2e/etc/passwd')).toBeNull();
});

it('refuses other hosts', () => {
  expect(resolveAppPath(ui, 'app://other/index.html')).toBeNull();
});
