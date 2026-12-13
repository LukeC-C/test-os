// Locks reach native apps (design §6.8): the UI tells the shell which apps and Chrome windows to hide.
import { act, render, waitFor } from '@testing-library/react';
import App from '../App';
import type { WorkspaceId } from '../config/schema';
import type { Lock } from '../locks/locks';
import { useLockStore } from '../locks/lockStore';
import { useAppTagStore } from '../personal/appTagStore';
import { fakeBridge, type FakeBridge } from '../test/fakeBridge';
import { installFakeOverlay } from '../test/fakeOverlay';
import type { DesktopApp } from './bridge';
import { lockedSet } from './locks';

const app = (id: string, wmClass: string | null): DesktopApp => ({ id, name: id, icon: null, wmClass });
const discord = app('discord', 'discord');
const konsole = app('org.kde.konsole', 'konsole');
const vlc = app('vlc', null);
const apps = [discord, konsole, vlc];
const tags: Record<string, WorkspaceId> = { 'org.kde.konsole': 'admin', vlc: 'school' };
const tagOf = (id: string) => tags[id] ?? 'personal';
const NOW = 1_000_000;
const lock = (workspaceId: WorkspaceId, type: 'in' | 'out', endsAt = NOW + 600_000): Lock => ({ workspaceId, type, endsAt });

describe('lockedSet', () => {
  it("with School locked in, hides every other Workspace's apps and Chrome but Admin's", () => {
    expect(lockedSet(apps, tagOf, [lock('school', 'in')], NOW)).toEqual({
      desktop: ['discord'],
      wmClass: ['wos-chrome-work', 'wos-chrome-personal', 'wos-chrome-design', 'wos-chrome-shopping', 'wos-chrome-calendar', 'discord'],
    });
  });

  it("with Personal locked out, hides only Personal's", () => {
    expect(lockedSet(apps, tagOf, [lock('personal', 'out')], NOW)).toEqual({ desktop: ['discord'], wmClass: ['wos-chrome-personal', 'discord'] });
  });

  it('hides nothing without a lock, or once it has ended', () => {
    expect(lockedSet(apps, tagOf, [], NOW)).toEqual({ desktop: [], wmClass: [] });
    expect(lockedSet(apps, tagOf, [lock('school', 'in', NOW)], NOW)).toEqual({ desktop: [], wmClass: [] });
  });
});

describe('in the shell', () => {
  let bridge: FakeBridge;
  let overlay: ReturnType<typeof installFakeOverlay>;
  beforeEach(() => {
    bridge = fakeBridge({ apps });
    window.wos = bridge;
    overlay = installFakeOverlay();
  });
  afterEach(() => {
    overlay.dispose();
    delete window.wos;
    vi.restoreAllMocks();
  });
  const sets = () => (bridge.calls['apps.setLocked'] ?? []).map(([s]) => s as { desktop: string[]; wmClass: string[] });

  it('Review Focus 5: a lock running when the shell starts reaches native apps with no lock change', async () => {
    useLockStore.setState({ locks: [{ workspaceId: 'school', type: 'in', endsAt: Date.now() + 600_000 }] });
    render(<App />);
    await waitFor(() => expect(sets().at(-1)?.desktop).toEqual(['discord', 'vlc'])); // both Personal's; Konsole is Admin's
  });

  it('follows the locks and the tags, and sends a set only when it changed', async () => {
    render(<App />);
    await waitFor(() => expect(sets()).toEqual([{ desktop: [], wmClass: [] }]));
    act(() => useLockStore.getState().start('personal', 'out', 10)); // Konsole is Admin's by default; VLC untagged is Personal's
    await waitFor(() => expect(sets().at(-1)).toEqual({ desktop: ['discord', 'vlc'], wmClass: ['wos-chrome-personal', 'discord'] }));
    act(() => useAppTagStore.getState().setTag('discord', 'work'));
    await waitFor(() => expect(sets().at(-1)).toEqual({ desktop: ['vlc'], wmClass: ['wos-chrome-personal'] }));
    const n = sets().length;
    act(() => useAppTagStore.getState().setTag('discord', 'design')); // between two open Workspaces: the same set
    act(() => useLockStore.getState().prune(Date.now() + 20 * 60_000)); // the lock ends
    await waitFor(() => expect(sets().at(-1)).toEqual({ desktop: [], wmClass: [] }));
    expect(sets()).toHaveLength(n + 1);
  });
});
