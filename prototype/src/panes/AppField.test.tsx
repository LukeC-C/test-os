import { act, fireEvent, render, screen } from '@testing-library/react';
import App from '../App';
import type { DesktopApp } from '../host/bridge';
import { useShellStore } from '../shell/store';
import { fakeBridge, type FakeBridge } from '../test/fakeBridge';
import { installFakeOverlay } from '../test/fakeOverlay';
import { useToastStore } from '../ui/toastStore';

beforeEach(() => {
  useShellStore.setState({ prereqPassed: ['personal'] });
  useShellStore.getState().openWorkspace('personal');
});
afterEach(() => vi.useRealTimers());

const positions = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-app-id]'))
    .map((b) => `${b.dataset.appId}@${b.style.left},${b.style.top}`)
    .sort()
    .join('|');

it('shows the personal apps with the fixed centre cluster', () => {
  render(<App />);
  for (const name of ['Discord', 'Gmail', 'Chrome']) {
    expect(screen.getByRole('button', { name })).toHaveAttribute('data-center', 'true');
  }
});

it('moving an app to another workspace removes it from Personal', () => {
  render(<App />);
  fireEvent.contextMenu(screen.getByRole('button', { name: 'Spotify' }));
  fireEvent.change(screen.getByRole('combobox', { name: 'Move Spotify to' }), { target: { value: 'design' } });
  expect(screen.queryByRole('button', { name: 'Spotify' })).toBeNull();
});

it('launching a Game Pass game says it runs in the Windows VM', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Starfall Tactics' }));
  expect(useToastStore.getState().toasts.at(-1)?.text).toBe('Launching Starfall Tactics in the Windows VM');
});

it('reshuffles each time the Home tab opens', () => {
  vi.useFakeTimers();
  vi.setSystemTime(1000);
  render(<App />);
  const before = positions();
  let id = '';
  act(() => {
    id = useShellStore.getState().openTab('personal', { kind: 'browser', title: 'x' });
  });
  expect(document.querySelector('[data-app-id]')).toBeNull();
  act(() => {
    vi.setSystemTime(2000);
    useShellStore.getState().closeTab('personal', id);
  });
  expect(positions()).not.toBe(before);
});

it('drawer opens to TBD', () => {
  render(<App />);
  expect(screen.queryByText('TBD')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Open drawer' }));
  expect(screen.getByText('TBD')).toBeInTheDocument();
});

describe('with the shell', () => {
  const app = (id: string, name: string, icon: string | null = null): DesktopApp => ({ id, name, icon, wmClass: null });
  let bridge: FakeBridge;
  let overlay: ReturnType<typeof installFakeOverlay>;
  beforeEach(() => {
    bridge = fakeBridge({
      apps: [
        app('discord', 'Discord', 'app://icon/nix/store/x-discord/share/pixmaps/discord.png'),
        app('google-chrome', 'Google Chrome'),
        app('org.kde.konsole', 'Konsole'),
        app('vlc', 'VLC media player'),
      ],
    });
    window.wos = bridge;
    overlay = installFakeOverlay();
  });
  afterEach(() => {
    overlay.dispose();
    delete window.wos;
    vi.restoreAllMocks();
  });

  it("lists the installed apps tagged Personal, with Discord, Chrome and Gmail in the centre", async () => {
    render(<App />);
    expect(await screen.findByRole('button', { name: 'VLC media player' })).toHaveAttribute('data-center', 'false');
    for (const name of ['Discord', 'Google Chrome', 'Gmail']) {
      expect(screen.getByRole('button', { name })).toHaveAttribute('data-center', 'true');
    }
    expect(screen.queryByRole('button', { name: 'Konsole' })).toBeNull(); // Admin by default
  });

  it('shows no mock apps or games', async () => {
    render(<App />);
    await screen.findByRole('button', { name: 'VLC media player' });
    expect(screen.queryByRole('button', { name: 'Spotify' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Starfall Tactics' })).toBeNull();
    expect(document.querySelectorAll('[data-app-id]')).toHaveLength(4);
  });

  it("draws an app's own icon, or its first letter", async () => {
    render(<App />);
    const discord = await screen.findByRole('button', { name: 'Discord' });
    expect(discord.querySelector('img')).toHaveAttribute('src', 'app://icon/nix/store/x-discord/share/pixmaps/discord.png');
    expect(screen.getByRole('button', { name: 'VLC media player' })).toHaveTextContent('V');
  });

  it('launches a native app through the shell', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'VLC media player' }));
    expect(bridge.calls['apps.launch']).toEqual([['vlc']]);
  });

  it('opens a web app as a browser tab', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Gmail' }));
    const s = useShellStore.getState();
    expect(s.tabs.personal?.at(-1)).toMatchObject({ kind: 'browser', title: 'Gmail', params: { url: 'https://mail.google.com' } });
    expect(s.view).toEqual({ kind: 'workspace', id: 'personal' });
  });

  it('moving a native app to another Workspace removes it from Personal', async () => {
    render(<App />);
    fireEvent.contextMenu(await screen.findByRole('button', { name: 'VLC media player' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Move VLC media player to' }), { target: { value: 'design' } });
    expect(screen.queryByRole('button', { name: 'VLC media player' })).toBeNull();
  });
});
