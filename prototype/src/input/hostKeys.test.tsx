// The shortcuts with the shell: keys come from the keys daemon's feed, and the DOM only fills in while the
// feed is down (design §6.4).
import { act, fireEvent, render } from '@testing-library/react';
import App from '../App';
import { useShellStore } from '../shell/store';
import { fakeBridge, type FakeBridge } from '../test/fakeBridge';
import { installFakeOverlay } from '../test/fakeOverlay';
import type { KeyFeedEvent } from '../host/bridge';

let bridge: FakeBridge;
let overlay: ReturnType<typeof installFakeOverlay>;
beforeEach(() => {
  bridge = fakeBridge();
  window.wos = bridge;
  overlay = installFakeOverlay();
});
afterEach(() => {
  overlay.dispose();
  delete window.wos;
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const feed = (...events: KeyFeedEvent[]) => act(() => events.forEach((e) => bridge.emit.key(e)));
const down = (token: string): KeyFeedEvent => ({ kind: 'down', token });
const up = (token: string): KeyFeedEvent => ({ kind: 'up', token });
const connected = (on: boolean): KeyFeedEvent => ({ kind: 'status', connected: on });
const inSchool = () => {
  useShellStore.setState({ prereqPassed: ['school'] });
  useShellStore.getState().openWorkspace('school');
};

it('Ctrl+Win from the feed goes Home and raises the shell once', () => {
  inSchool();
  render(<App />);
  feed(connected(true), down('Control'), down('Super'), up('Super'), up('Control'));
  expect(useShellStore.getState().view.kind).toBe('home');
  expect(bridge.calls['system.raise']).toEqual([[]]);
});

it("Win+S from the feed toggles music and doesn't raise the shell", () => {
  render(<App />);
  feed(connected(true), down('Super'), down('KeyS'), up('KeyS'), up('Super'));
  expect(useShellStore.getState().musicVisible).toBe(true);
  expect(bridge.calls['system.raise']).toBeUndefined();
});

it('Win+Ctrl+scroll from the feed sets the volume through the shell', () => {
  render(<App />);
  feed(connected(true), down('Control'), down('Super'), { kind: 'wheel', deltaY: -100 });
  expect(useShellStore.getState().volume).toBe(55);
  expect(bridge.calls['system.setVolume']).toEqual([[55]]);
  // Releasing after a scroll doesn't go Home (the engine's rule, now fed by the daemon).
  inSchool();
  feed(up('Super'), up('Control'));
  expect(useShellStore.getState().view.kind).toBe('workspace');
});

it("the shell's volume updates the store without echoing back", () => {
  render(<App />);
  act(() => bridge.emit.volume(30));
  expect(useShellStore.getState().volume).toBe(30);
  expect(bridge.calls['system.setVolume']).toBeUndefined();
});

describe('Review Focus 1: the feed dropping mid-hold', () => {
  it('forgets the held Win key: no dial, and the DOM takes over', () => {
    vi.useFakeTimers();
    render(<App />);
    feed(connected(true), down('Super'), connected(false));
    act(() => void vi.advanceTimersByTime(300));
    expect(useShellStore.getState().dialOpen).toBe(false);
    // Win isn't still held: S alone does nothing.
    fireEvent.keyDown(window, { key: 's', code: 'KeyS' });
    expect(useShellStore.getState().musicVisible).toBe(false);
    // DOM keys work again.
    inSchool();
    fireEvent.keyDown(window, { key: 'Control' });
    fireEvent.keyDown(window, { key: 'Meta' });
    fireEvent.keyUp(window, { key: 'Meta' });
    expect(useShellStore.getState().view.kind).toBe('home');
  });

  it('ignores DOM keys while the feed is connected', () => {
    inSchool();
    render(<App />);
    feed(connected(true));
    fireEvent.keyDown(window, { key: 'Control' });
    fireEvent.keyDown(window, { key: 'Meta' });
    fireEvent.keyUp(window, { key: 'Meta' });
    expect(useShellStore.getState().view.kind).toBe('workspace');
  });
});
