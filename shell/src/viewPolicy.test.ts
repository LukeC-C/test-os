import { describe, expect, it } from 'vitest';
import { chromeUserAgent, isShellUrl, partitionFor, viewIdFor } from './viewPolicy';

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
