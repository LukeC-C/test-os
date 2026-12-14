import { act, fireEvent, render, screen, within } from '@testing-library/react';
import Shell from '../shell/Shell';
import { useShellStore } from '../shell/store';
import BrowserPane, { BrowserTab } from '../panes/BrowserPane';
import { fakeBridge, type FakeBridge } from '../test/fakeBridge';
import { installFakeOverlay } from '../test/fakeOverlay';
import type { ViewState } from './bridge';
import WebPane from './WebPane';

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
});

const ID = 'school:browser:t1';
const state = (over: Partial<ViewState> = {}): ViewState => ({
  id: ID, url: 'https://a.test/', title: 'A', favicon: null, loading: false, canGoBack: false, canGoForward: false, asleep: false, ...over,
});
const pane = () => render(<WebPane viewId={ID} workspace="school" url="https://a.test/" keepAwake={false} tabsIn="pane" />);
const navs = () => (bridge.calls['views.nav'] ?? []).map((c) => c[1]);
const emitState = (over: Partial<ViewState> = {}) => act(() => bridge.emit.view({ type: 'state', state: state(over) }));

describe('controls row', () => {
  it('back, forward and reload drive the view and follow its history', () => {
    pane();
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Forward' })).toBeDisabled();
    emitState({ canGoBack: true, canGoForward: true });
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    fireEvent.click(screen.getByRole('button', { name: 'Forward' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(navs()).toEqual([{ type: 'back' }, { type: 'forward' }, { type: 'reload' }]);
  });

  it('shows Stop and a loading indicator while loading', () => {
    pane();
    emitState({ loading: true });
    expect(screen.getByRole('progressbar', { name: 'Loading' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(navs()).toEqual([{ type: 'stop' }]);
  });

  it('the address bar shows the page and goes where you type', () => {
    pane();
    emitState({ url: 'https://a.test/page' });
    const box = screen.getByRole('textbox', { name: 'Address' });
    expect(box).toHaveValue('https://a.test/page');
    const go = (text: string) => {
      fireEvent.change(box, { target: { value: text } });
      fireEvent.keyDown(box, { key: 'Enter' });
    };
    go('example.com/x');
    go('http://plain.test');
    go('what is a lemma');
    expect(navs()).toEqual([
      { type: 'go', url: 'https://example.com/x' },
      { type: 'go', url: 'http://plain.test' },
      { type: 'go', url: 'https://duckduckgo.com/?q=what%20is%20a%20lemma' },
    ]);
  });

  it('Ctrl+L from the page focuses the address bar', () => {
    pane();
    act(() => bridge.emit.view({ type: 'command', id: ID, command: 'focusAddress' }));
    expect(screen.getByRole('textbox', { name: 'Address' })).toHaveFocus();
  });

  it('Ctrl+F from the page opens a focused find bar; Escape closes it', () => {
    pane();
    act(() => bridge.emit.view({ type: 'command', id: ID, command: 'find' }));
    const find = screen.getByRole('searchbox', { name: 'Find in page' });
    expect(find).toHaveFocus();
    fireEvent.change(find, { target: { value: 'lemma' } });
    fireEvent.keyDown(find, { key: 'Enter' });
    fireEvent.keyDown(find, { key: 'Enter', shiftKey: true });
    fireEvent.keyDown(find, { key: 'Escape' });
    expect(navs()).toEqual([
      { type: 'find', text: 'lemma', forward: true },
      { type: 'find', text: 'lemma', forward: false },
      { type: 'findStop' },
    ]);
    expect(screen.queryByRole('searchbox', { name: 'Find in page' })).toBeNull();
  });

  it('Open in Chrome hands the current page to Chrome in this Workspace', () => {
    pane();
    emitState({ url: 'https://a.test/now' });
    fireEvent.click(screen.getByRole('button', { name: 'Open in Chrome' }));
    expect(bridge.calls['apps.openInChrome']).toEqual([['school', 'https://a.test/now']]);
  });
});

describe('new tabs from pages', () => {
  it('a pane with a tab strip opens the link in a new in-pane tab', () => {
    render(<BrowserPane workspaceId="school" paneId="browser" label="LMS" url="https://lms.test" />);
    act(() => bridge.emit.view({ type: 'newTab', from: 'school:browser:t1', url: 'https://lms.test/doc' }));
    expect((bridge.calls['views.show'] ?? []).at(-1)![0]).toMatchObject({ id: 'school:browser:t2', url: 'https://lms.test/doc' });
    expect(screen.getAllByRole('button', { name: /New tab|LMS/ })).toHaveLength(2);
  });

  it('a Workspace browser tab with new tabs allowed opens a Workspace tab', () => {
    const tab = { id: 'x1', kind: 'browser' as const, title: 'T', params: { url: 'https://shop.test' } };
    render(<BrowserTab workspaceId="shopping" tab={tab} />);
    act(() => bridge.emit.view({ type: 'newTab', from: 'shopping:tab:x1', url: 'https://shop.test/item' }));
    const tabs = useShellStore.getState().tabs.shopping ?? [];
    expect(tabs.at(-1)).toMatchObject({ kind: 'browser', params: { url: 'https://shop.test/item' } });
  });
});

describe('prompts and downloads', () => {
  it('a permission request asks in the overlay, and the answer goes back', () => {
    render(<Shell />);
    act(() => bridge.emit.permission({ id: 7, workspace: 'school', origin: 'https://meet.test', permission: 'media' }));
    const o = within(overlay.doc.body);
    expect(o.getByText('https://meet.test wants to use your camera and microphone')).toBeInTheDocument();
    fireEvent.click(o.getByRole('button', { name: 'Allow' }));
    expect(bridge.calls['permissions.answer']).toEqual([[7, true]]);
    expect(o.queryByText(/wants to use/)).toBeNull();
  });

  it.each([
    ['display-capture', 'your screen'],
    ['notifications', 'notifications'],
    ['geolocation', 'your location'],
  ] as const)('%s is asked as "%s", and Block denies it', (permission, what) => {
    render(<Shell />);
    act(() => bridge.emit.permission({ id: 3, workspace: 'work', origin: 'https://x.test', permission }));
    const o = within(overlay.doc.body);
    expect(o.getByText(`https://x.test wants to use ${what}`)).toBeInTheDocument();
    fireEvent.click(o.getByRole('button', { name: 'Block' }));
    expect(bridge.calls['permissions.answer']).toEqual([[3, false]]);
  });

  it('a remembered Block toasts, and Ask next time clears it', () => {
    render(<Shell />);
    act(() => bridge.emit.blocked({ workspace: 'school', origin: 'https://meet.test', permission: 'media' }));
    const o = within(overlay.doc.body);
    expect(o.getByText('Blocked your camera and microphone for https://meet.test')).toBeInTheDocument();
    fireEvent.click(o.getByRole('button', { name: 'Ask next time' }));
    expect(bridge.calls['permissions.forget']).toEqual([['school', 'https://meet.test', 'media']]);
  });

  it('a finished download toasts with Show in folder', () => {
    render(<Shell />);
    act(() => bridge.emit.download({ name: 'notes.pdf', path: '/home/wos/Downloads/notes.pdf' }));
    const o = within(overlay.doc.body);
    expect(o.getByText('Downloaded notes.pdf')).toBeInTheDocument();
    fireEvent.click(o.getByRole('button', { name: 'Show in folder' }));
    expect(bridge.calls['downloads.show']).toEqual([['/home/wos/Downloads/notes.pdf']]);
  });
});
