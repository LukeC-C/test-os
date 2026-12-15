import { describe, expect, it } from 'vitest';
import { chromeOnlyHost, chromeUserAgent, isShellUrl, newWindowAction, paneKey, partitionFor, viewIdFor } from './viewPolicy';

describe('viewPolicy', () => {
  it('gives each Workspace its own persistent session', () => {
    expect(partitionFor('work')).toBe('persist:ws-work');
    expect(partitionFor('school')).not.toBe(partitionFor('work'));
  });

  it('strips the app and Electron tokens from the user agent', () => {
    const ua =
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) workspace-os/0.1.0 Chrome/140.0.0.0 Electron/45.4.1 Safari/537.36';
    expect(chromeUserAgent(ua)).toBe(
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
    );
  });

  it('names views by Workspace, pane and tab', () => {
    expect(viewIdFor('school', 'browser', 't1')).toBe('school:browser:t1');
    expect(viewIdFor('work', 'email')).toBe('work:email');
    expect(viewIdFor('shopping', 'tab', 'tx9')).toBe('shopping:tab:tx9');
  });

  it('recognises the shell origin, which web views must never load', () => {
    expect(isShellUrl('app://shell/index.html')).toBe(true);
    expect(isShellUrl('APP://shell/')).toBe(true);
    expect(isShellUrl('https://example.com/app://shell')).toBe(false);
  });
});

describe('chromeOnlyHost', () => {
  const list = ['accounts.google.com'];

  it('matches a listed host and its subdomains, in any case', () => {
    expect(chromeOnlyHost('https://accounts.google.com/v3/signin?continue=x', list)).toBe(true);
    expect(chromeOnlyHost('https://ACCOUNTS.google.com/', list)).toBe(true);
    expect(chromeOnlyHost('https://eu.accounts.google.com/', list)).toBe(true);
    expect(chromeOnlyHost('http://accounts.google.com:8080/', list)).toBe(true);
  });

  it('leaves other hosts, look-alikes and non-web URLs alone', () => {
    expect(chromeOnlyHost('https://mail.google.com/', list)).toBe(false);
    expect(chromeOnlyHost('https://notaccounts.google.com/', list)).toBe(false);
    expect(chromeOnlyHost('https://accounts.google.com.evil.test/', list)).toBe(false);
    expect(chromeOnlyHost('https://evil.test/?u=accounts.google.com', list)).toBe(false);
    expect(chromeOnlyHost('about:blank', list)).toBe(false);
    expect(chromeOnlyHost('file:///accounts.google.com', list)).toBe(false);
    expect(chromeOnlyHost('not a url', list)).toBe(false);
  });

  it('takes entries written with a leading dot or *., and ignores blank ones', () => {
    expect(chromeOnlyHost('https://login.example.test/', ['*.example.test'])).toBe(true);
    expect(chromeOnlyHost('https://example.test/', ['.example.test'])).toBe(true);
    expect(chromeOnlyHost('https://example.test/', ['', '  '])).toBe(false);
    expect(chromeOnlyHost('https://example.test/', [])).toBe(false);
  });
});

describe('matchesPrefix', () => {
  it('closes a whole Workspace with a trailing colon', async () => {
    const { matchesPrefix } = await import('./viewPolicy');
    expect(matchesPrefix('school:browser:t1', 'school:')).toBe(true);
    expect(matchesPrefix('schooltwo:browser', 'school:')).toBe(false);
  });

  it('closes one view and its children, never a sibling whose id only starts the same', async () => {
    const { matchesPrefix } = await import('./viewPolicy');
    expect(matchesPrefix('school:browser:t1', 'school:browser:t1')).toBe(true);
    expect(matchesPrefix('school:browser:t10', 'school:browser:t1')).toBe(false);
    expect(matchesPrefix('school:browser:t1', 'school:browser')).toBe(true);
  });
});

describe('newWindowAction', () => {
  const d = (over: Partial<{ url: string; disposition: string; features: string }>) => ({ url: 'https://x.test', disposition: 'foreground-tab', features: '', ...over });
  it('a sized window.open is a real pop-up (sign-in flows)', () => {
    expect(newWindowAction(d({ features: 'width=500,height=600' }), 'pane')).toBe('popup');
    expect(newWindowAction(d({ features: 'height=600' }), 'none')).toBe('popup');
    expect(newWindowAction(d({ disposition: 'new-window' }), 'pane')).toBe('popup');
  });
  it('an ordinary new-tab link opens a tab where tabs are allowed, else in place', () => {
    expect(newWindowAction(d({ disposition: 'foreground-tab' }), 'pane')).toBe('tab');
    expect(newWindowAction(d({ disposition: 'background-tab' }), 'workspace')).toBe('tab');
    expect(newWindowAction(d({ disposition: 'foreground-tab' }), 'none')).toBe('same');
  });
});

describe('paneKey', () => {
  const k = (key: string, mods: Partial<{ control: boolean; alt: boolean; shift: boolean }> = {}) =>
    paneKey({ key, control: false, alt: false, shift: false, ...mods });
  it('maps the browser keys', () => {
    expect(k('l', { control: true })).toBe('focusAddress');
    expect(k('L', { control: true })).toBe('focusAddress');
    expect(k('r', { control: true })).toEqual({ type: 'reload' });
    expect(k('ArrowLeft', { alt: true })).toEqual({ type: 'back' });
    expect(k('ArrowRight', { alt: true })).toEqual({ type: 'forward' });
    expect(k('f', { control: true })).toBe('find');
    expect(k('=', { control: true })).toEqual({ type: 'zoom', step: 1 });
    expect(k('+', { control: true, shift: true })).toEqual({ type: 'zoom', step: 1 });
    expect(k('-', { control: true })).toEqual({ type: 'zoom', step: -1 });
    expect(k('0', { control: true })).toEqual({ type: 'zoom', step: 0 });
  });
  it('leaves other keys to the page', () => {
    expect(k('L', { control: true, shift: true })).toBeNull();
    expect(k('l')).toBeNull();
    expect(k('ArrowLeft')).toBeNull();
    expect(k('r', { control: true, alt: true })).toBeNull();
  });
});
