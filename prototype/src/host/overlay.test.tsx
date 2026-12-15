import { act, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../App';
import { useAuthStore } from '../auth/authStore';
import { useConfigStore } from '../config/configStore';
import { defaultRaw } from '../config/defaults';
import MusicOverlay from '../music/MusicOverlay';
import { useMusicStore } from '../music/musicStore';
import VolumeHud from '../shell/VolumeHud';
import { useShellStore } from '../shell/store';
import { useProductsStore } from '../shopping/productsStore';
import { fakeBridge, type FakeBridge } from '../test/fakeBridge';
import Toasts from '../ui/Toasts';
import { useToastStore } from '../ui/toastStore';
import WorkspacePopups from '../workspace/WorkspacePopups';
import { useAgentStore } from '../agents/agentStore';
import { useFreezeStore } from './freeze';
import { useWebStore } from './webStore';
import OverlayPortal from './OverlayPortal';

type FakeWin = Window & { closed: boolean };
let bridge: FakeBridge;
let overlayDoc: Document;
let fakeWin: FakeWin | null = null;
let frame: HTMLIFrameElement | null = null;
let launcherFrame: HTMLIFrameElement | null = null;
let launcherWin: FakeWin | null = null;
const box = { x: 900, y: 700, left: 900, top: 700, width: 340, height: 120, right: 1240, bottom: 820, toJSON() {} } as DOMRect;

const openSchool = () => {
  useShellStore.setState({ prereqPassed: ['school'] });
  useShellStore.getState().openWorkspace('school');
};

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(box);
});
afterEach(() => {
  if (fakeWin) fakeWin.closed = true; // the next test opens a fresh overlay
  if (launcherWin) launcherWin.closed = true;
  fakeWin = launcherWin = null;
  frame?.remove();
  launcherFrame?.remove();
  frame = launcherFrame = null;
  delete window.wos;
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function withHost() {
  bridge = fakeBridge();
  window.wos = bridge;
  // A real (iframe) document stands in for the overlay window's, so it has a window of its own.
  frame = document.createElement('iframe');
  document.body.appendChild(frame);
  const w = frame.contentWindow as Window & typeof globalThis;
  overlayDoc = w.document;
  vi.spyOn(w.HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(box);
  fakeWin = { document: overlayDoc, closed: false, close: vi.fn() } as unknown as FakeWin;
  // The launcher's window is another one (it can take the keyboard; the overlay can't).
  launcherFrame = document.createElement('iframe');
  document.body.appendChild(launcherFrame);
  launcherWin = { document: launcherFrame.contentWindow!.document, closed: false, close: vi.fn() } as unknown as FakeWin;
  vi.spyOn(window, 'open').mockImplementation((_url, name) => (name === 'wos-launcher' ? launcherWin : fakeWin));
}
const regions = () => bridge.calls['overlay.setRegions'] ?? [];
// Shell.tsx puts the music overlay in the portal; these tests do the same on their own.
const music = () => (
  <OverlayPortal>
    <MusicOverlay />
  </OverlayPortal>
);

describe('without a host', () => {
  it('overlays render inline as before', () => {
    useShellStore.setState({ musicVisible: true });
    useToastStore.getState().push('Saved');
    useAgentStore.getState().pushPopup({ id: 'p1', workspaceId: 'school', agentId: 'email', text: 'Timetable posted', at: 1 });
    render(
      <>
        <MusicOverlay />
        <Toasts />
        <VolumeHud />
        <WorkspacePopups workspaceId="school" />
      </>,
    );
    expect(screen.getByTestId('music-overlay')).toBeInTheDocument();
    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(screen.getByText('Timetable posted')).toBeInTheDocument();
  });
});

describe('with a host', () => {
  beforeEach(withHost);

  it('opens one overlay window and renders the floating UI into it', () => {
    useToastStore.getState().push('Saved');
    useAgentStore.getState().pushPopup({ id: 'p1', workspaceId: 'school', agentId: 'email', text: 'Timetable posted', at: 1 });
    openSchool();
    render(<App />);
    expect(vi.mocked(window.open).mock.calls.filter(([, name]) => name === 'wos-overlay')).toHaveLength(1);
    expect(overlayDoc.title).toBe('wos-overlay');
    const o = within(overlayDoc.body);
    expect(o.getByTestId('music-overlay')).toBeInTheDocument();
    expect(o.getByText('Saved')).toBeInTheDocument();
    expect(o.getByText('Timetable posted')).toBeInTheDocument();
    expect(screen.queryByTestId('music-overlay')).toBeNull();
    act(() => useShellStore.getState().setVolume(70));
    expect(o.getByText('Volume 70')).toBeInTheDocument();
  });

  it('takes over an overlay a previous load left open, without reloading it', () => {
    // After the shell UI reloads, the named window is still there with the old page's leftovers.
    overlayDoc.title = '';
    overlayDoc.head.innerHTML = '<style id="old-style">.x {}</style>';
    overlayDoc.body.innerHTML = '<div id="old">left over</div>';
    render(music());
    expect(window.open).toHaveBeenCalledWith('', 'wos-overlay');
    expect(overlayDoc.title).toBe('wos-overlay');
    expect(overlayDoc.getElementById('old')).toBeNull();
    expect(overlayDoc.getElementById('old-style')).toBeNull();
    expect(within(overlayDoc.body).getByTestId('music-overlay')).toBeInTheDocument();
  });

  it("copies the shell UI's styles into the overlay", () => {
    const style = document.createElement('style');
    style.textContent = '.music { color: red; }';
    document.head.appendChild(style);
    render(music());
    expect(overlayDoc.head.innerHTML).toContain('.music { color: red; }');
    style.remove();
  });

  it('controls inside the overlay still drive the stores', () => {
    useShellStore.setState({ musicVisible: true });
    render(music());
    const playing = useMusicStore.getState().playing;
    fireEvent.click(within(overlayDoc.body).getByRole('button', { name: playing ? 'Pause' : 'Play' }));
    expect(useMusicStore.getState().playing).toBe(!playing);
  });

  it('reports one input region while music shows, and none after it hides', () => {
    render(music());
    expect(regions().at(-1)).toEqual([[]]);
    act(() => useShellStore.getState().toggleMusic());
    expect(regions().at(-1)).toEqual([[{ x: 900, y: 700, width: 340, height: 120 }]]);
    act(() => useShellStore.getState().toggleMusic());
    expect(regions().at(-1)).toEqual([[]]);
  });

  it('the lock menu freezes the views once, and closing it thaws them', () => {
    openSchool();
    render(<App />);
    act(() => useShellStore.getState().setLockMenuOpen(true));
    expect(bridge.calls['views.freeze']).toEqual([[true]]);
    expect(useFreezeStore.getState()).toMatchObject({ frozen: true, blur: false });
    act(() => useShellStore.getState().setLockMenuOpen(false));
    expect(bridge.calls['views.freeze']).toEqual([[true], [false]]);
    expect(useFreezeStore.getState().frozen).toBe(false);
  });

  it('a failed prereq check freezes with blur', () => {
    useAuthStore.setState({ signedOut: ['lms'] });
    openSchool();
    render(<App />);
    expect(bridge.calls['views.freeze']).toEqual([[true]]);
    expect(useFreezeStore.getState()).toMatchObject({ frozen: true, blur: true });
  });

  it('the Shopping reading blur freezes with blur', () => {
    useShellStore.setState({ prereqPassed: ['shopping'] });
    useShellStore.getState().openWorkspace('shopping');
    render(<App />);
    act(() => useProductsStore.setState({ reading: 'A tab' }));
    expect(useFreezeStore.getState()).toMatchObject({ frozen: true, blur: true });
  });

  it('a frozen web pane shows its snapshot, blurred when asked', () => {
    openSchool();
    render(<App />);
    act(() => useShellStore.getState().setLockMenuOpen(true));
    act(() => bridge.emit.view({ type: 'snapshot', id: 'school:browser:t1', dataUrl: 'data:image/png;base64,AAA' }));
    const img = document.querySelector('[data-view-id="school:browser:t1"] img') as HTMLImageElement;
    expect(img.src).toBe('data:image/png;base64,AAA');
    expect(img).not.toHaveClass('web-pane__snapshot--blur');
    act(() => useShellStore.getState().setLockMenuOpen(false));
    expect(document.querySelector('[data-view-id="school:browser:t1"] img')).toBeNull();
  });

  it("the lock button's tooltip renders in the overlay", () => {
    vi.useFakeTimers();
    openSchool();
    render(<App />);
    const lockButton = screen.getByRole('button', { name: 'Lock menu' });
    fireEvent.mouseEnter(lockButton.closest('.tooltip-anchor')!);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(within(overlayDoc.body).getByRole('tooltip')).toBeInTheDocument();
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('sends the configured UI scale to the shell', () => {
    const raw = defaultRaw();
    useConfigStore.getState().applyRaw({ ...raw, system: { ...(raw.system as object), uiScale: 1.25 } });
    render(<App />);
    expect(bridge.calls['system.setUiScale']).toEqual([[1.25]]);
  });

  it('sends the configured sleep timeout to the shell', () => {
    const raw = defaultRaw();
    useConfigStore.getState().applyRaw({ ...raw, system: { ...(raw.system as object), sleepAfterMin: 3 } });
    render(<App />);
    expect(bridge.calls['system.setSleepAfterMin']).toEqual([[3]]);
  });

  it('sends the Chrome-only hosts to the shell', () => {
    const raw = defaultRaw();
    useConfigStore.getState().applyRaw({ ...raw, system: { ...(raw.system as object), chromeOnly: ['login.example.test'] } });
    render(<App />);
    expect(bridge.calls['system.setChromeOnly']).toEqual([[['login.example.test']]]);
  });

  it("keeps up with views whose pane isn't on screen", () => {
    render(<App />);
    const state = { id: 'school:browser:t1', url: 'https://bg.test/', title: 'Background', favicon: null, loading: false, canGoBack: false, canGoForward: false };
    act(() => bridge.emit.view({ type: 'state', state: { ...state, asleep: true } }));
    expect(useWebStore.getState().titles['school:browser:t1']).toBe('Background');
    expect(useWebStore.getState().asleep['school:browser:t1']).toBe(true);
    act(() => bridge.emit.view({ type: 'state', state: { ...state, asleep: false } }));
    expect(useWebStore.getState().asleep['school:browser:t1']).toBeFalsy();
  });
});
