// The launcher (design §6.2): Alt+Space finds native apps and web apps, minus those in locked Workspaces.
import { act, fireEvent, render, within } from '@testing-library/react';
import App from '../App';
import type { WebApp, WorkspaceId } from '../config/schema';
import { useConfigStore } from '../config/configStore';
import { defaultRaw } from '../config/defaults';
import { isAccessible, type Lock } from '../locks/locks';
import { useLockStore } from '../locks/lockStore';
import { tagOf, useAppTagStore } from '../personal/appTagStore';
import { useShellStore } from '../shell/store';
import { fakeBridge, type FakeBridge } from '../test/fakeBridge';
import { installFakeOverlay } from '../test/fakeOverlay';
import type { DesktopApp, KeyFeedEvent } from './bridge';
import { launcherItems } from './launcher';

const app = (id: string, name: string): DesktopApp => ({ id, name, icon: null, wmClass: null });
const discord = app('discord', 'Discord');
const konsole = app('org.kde.konsole', 'Konsole');
const audio = app('org.audio.editor', 'Audio Editor');
const gmail: WebApp = { id: 'gmail', name: 'Gmail', url: 'https://mail.google.com', workspace: 'personal' };
const NOW = 1_000_000;
const lockedBy = (locks: Lock[]) => (ws: WorkspaceId) => !isAccessible(ws, locks, NOW);
const tags = (t: Record<string, WorkspaceId>) => (id: string) => t[id] ?? 'personal';
const names = (items: ReturnType<typeof launcherItems>) => items.map((i) => (i.kind === 'app' ? i.app.name : i.web.name));

describe('launcherItems', () => {
  it('drops apps of Workspaces a lock-in shuts, but keeps Admin', () => {
    const locked = lockedBy([{ workspaceId: 'school', type: 'in', endsAt: NOW + 60_000 }]);
    const items = launcherItems([discord, konsole], [], tags({ 'org.kde.konsole': 'admin' }), locked, '');
    expect(names(items)).toEqual(['Konsole']);
    expect(items[0]).toEqual({ kind: 'app', app: konsole, workspace: 'admin' });
  });

  it('puts names that start with the query before names that only contain it', () => {
    const items = launcherItems([audio, discord, konsole], [], tags({}), () => false, 'DI');
    expect(names(items)).toEqual(['Discord', 'Audio Editor']);
  });

  it("drops a web app while its Workspace is locked out", () => {
    const locked = lockedBy([{ workspaceId: 'personal', type: 'out', endsAt: NOW + 60_000 }]);
    expect(names(launcherItems([], [gmail], tags({}), locked, ''))).toEqual([]);
    expect(names(launcherItems([], [gmail], tags({}), () => false, 'mail'))).toEqual(['Gmail']);
  });

  it('sorts everything by name with no query', () => {
    expect(names(launcherItems([konsole, discord], [gmail], tags({}), () => false, ''))).toEqual(['Discord', 'Gmail', 'Konsole']);
  });
});

describe('tagOf', () => {
  it("is the person's own tag, then the config's default, then Personal", () => {
    expect(tagOf('org.kde.konsole')).toBe('admin'); // system.json's defaultAppTags
    expect(tagOf('some.new.app')).toBe('personal');
    useAppTagStore.getState().setTag('org.kde.konsole', 'work');
    expect(tagOf('org.kde.konsole')).toBe('work');
  });
});

describe('the Launcher', () => {
  let bridge: FakeBridge;
  let overlay: ReturnType<typeof installFakeOverlay>;
  beforeEach(() => {
    bridge = fakeBridge({ apps: [discord, konsole, audio] });
    window.wos = bridge;
    overlay = installFakeOverlay();
  });
  afterEach(() => {
    overlay.dispose();
    delete window.wos;
    vi.restoreAllMocks();
  });

  const feed = (...events: KeyFeedEvent[]) => act(() => events.forEach((e) => bridge.emit.key(e)));
  const altSpace = () =>
    feed({ kind: 'status', connected: true }, { kind: 'down', token: 'Alt' }, { kind: 'down', token: 'Space' }, { kind: 'up', token: 'Space' }, { kind: 'up', token: 'Alt' });
  const inOverlay = () => within(overlay.docOf('wos-launcher').body); // the launcher's own floating window
  const search = () => inOverlay().getByRole('searchbox', { name: 'Search apps' });

  it('Alt+Space opens it in its floating window and has the shell give that window the keyboard', async () => {
    render(<App />);
    expect(inOverlay().queryByRole('dialog', { name: 'Launcher' })).toBeNull();
    altSpace();
    expect(inOverlay().getByRole('dialog', { name: 'Launcher' })).toBeInTheDocument();
    expect(within(overlay.doc.body).queryByRole('dialog', { name: 'Launcher' })).toBeNull(); // not the overlay: it can't take focus
    expect(bridge.calls['overlay.setFocusable']).toEqual([[true]]);
    expect(await inOverlay().findByRole('option', { name: 'Discord' })).toBeInTheDocument();
  });

  it('Enter launches the first match', async () => {
    render(<App />);
    altSpace();
    await inOverlay().findByRole('option', { name: 'Discord' });
    fireEvent.change(search(), { target: { value: 'kon' } });
    fireEvent.keyDown(search(), { key: 'Enter' });
    expect(bridge.calls['apps.launch']).toEqual([['org.kde.konsole']]);
    expect(inOverlay().queryByRole('dialog', { name: 'Launcher' })).toBeNull();
    expect(bridge.calls['overlay.setFocusable']).toEqual([[true], [false]]);
  });

  it('arrow keys pick another match', async () => {
    render(<App />);
    altSpace();
    await inOverlay().findByRole('option', { name: 'Discord' });
    fireEvent.change(search(), { target: { value: 'd' } }); // Discord, then Audio Editor
    fireEvent.keyDown(search(), { key: 'ArrowDown' });
    expect(inOverlay().getByRole('option', { name: 'Audio Editor' })).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(search(), { key: 'Enter' });
    expect(bridge.calls['apps.launch']).toEqual([['org.audio.editor']]);
  });

  it('Enter on a web app opens it as a browser tab in its Workspace and goes there', async () => {
    useShellStore.setState({ prereqPassed: ['school'] });
    render(<App />);
    const raw = defaultRaw();
    const webApps: WebApp[] = [{ id: 'mail', name: 'Mail', url: 'https://mail.example.test', workspace: 'school' }];
    act(() => useConfigStore.getState().applyRaw({ ...raw, system: { ...(raw.system as object), webApps } }));
    altSpace();
    fireEvent.change(search(), { target: { value: 'mail' } });
    fireEvent.keyDown(search(), { key: 'Enter' });
    const s = useShellStore.getState();
    expect(s.view).toEqual({ kind: 'workspace', id: 'school' });
    const tab = s.tabs.school?.at(-1);
    expect(tab).toMatchObject({ kind: 'browser', title: 'Mail', params: { url: 'https://mail.example.test' } });
    expect(s.activeTab.school).toBe(tab?.id);
  });

  it('leaves out what a lock shuts', async () => {
    useLockStore.setState({ locks: [{ workspaceId: 'school', type: 'in', endsAt: Date.now() + 600_000 }] });
    render(<App />);
    altSpace();
    expect(await inOverlay().findByRole('option', { name: 'Konsole' })).toBeInTheDocument();
    expect(inOverlay().queryByRole('option', { name: 'Discord' })).toBeNull();
  });

  it('Escape closes it and gives the keyboard back', async () => {
    render(<App />);
    altSpace();
    await inOverlay().findByRole('option', { name: 'Discord' });
    fireEvent.keyDown(search(), { key: 'Escape' });
    expect(inOverlay().queryByRole('dialog', { name: 'Launcher' })).toBeNull();
    expect(bridge.calls['overlay.setFocusable']).toEqual([[true], [false]]);
    expect(bridge.calls['apps.launch']).toBeUndefined();
  });
});
