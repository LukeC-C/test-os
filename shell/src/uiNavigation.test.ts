import { uiMayNavigate } from './uiNavigation';

describe('uiMayNavigate', () => {
  it('lets the UI reload its own page', () => {
    expect(uiMayNavigate('app://shell/index.html', 'app://shell/index.html')).toBe(true);
    expect(uiMayNavigate('http://localhost:5173/?x=1', 'http://localhost:5173')).toBe(true);
  });

  it('refuses web pages, dropped files and other app:// hosts', () => {
    for (const url of ['https://example.com/', 'file:///home/wos/Downloads/x.html', 'app://icon/x.png', 'data:text/html,x', 'not a url']) {
      expect(uiMayNavigate(url, 'app://shell/index.html'), url).toBe(false);
    }
    expect(uiMayNavigate('http://localhost:5174/', 'http://localhost:5173')).toBe(false);
  });
});
