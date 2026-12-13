import path from 'node:path';
import { resolveAppPath, resolveIconPath } from './protocol';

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

describe('app://icon', () => {
  const roots = ['/run/current-system/sw/share', '/nix/store', '/home/wos/.local/share'];
  const real = (p: string) => p; // no symlinks in these cases
  it('serves icon files under the allowed roots', () => {
    expect(resolveIconPath('app://icon/nix/store/abc-vlc/share/icons/vlc.png', roots, real)).toBe('/nix/store/abc-vlc/share/icons/vlc.png');
    expect(resolveIconPath('app://icon/home/wos/.local/share/icons/x%20y.svg', roots, real)).toBe('/home/wos/.local/share/icons/x y.svg');
  });

  it('refuses anything else', () => {
    expect(resolveIconPath('app://icon/etc/passwd', roots, real)).toBeNull();
    expect(resolveIconPath('app://icon/nix/store/abc/secret.txt', roots, real)).toBeNull();
    expect(resolveIconPath('app://icon/nix/store/../../etc/x.png', roots, real)).toBeNull();
    expect(resolveIconPath('app://icon/home/wos/.local/share-evil/x.png', roots, real)).toBeNull();
  });

  it('takes a root that is itself a symlink by where it really is', () => {
    const moved = (p: string) => p.replace('/home/wos/', '/data/home/wos/');
    expect(resolveIconPath('app://icon/home/wos/.local/share/icons/x.png', ['/home/wos/.local/share'], moved)).toBe('/data/home/wos/.local/share/icons/x.png');
  });

  it('judges a symlink by where it really points', () => {
    const link = (p: string) => (p === '/home/wos/.local/share/icons/evil.png' ? '/etc/evil.png' : p);
    expect(resolveIconPath('app://icon/home/wos/.local/share/icons/evil.png', roots, link)).toBeNull();
  });
});
