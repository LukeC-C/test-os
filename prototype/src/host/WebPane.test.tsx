import { act, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../App';
import EmailPane from '../panes/EmailPane';
import BrowserPane, { BrowserTab } from '../panes/BrowserPane';
import WorkTabsPane from '../panes/WorkTabsPane';
import { useShellStore } from '../shell/store';
import { useProductsStore } from '../shopping/productsStore';
import { fakeBridge, type FakeBridge } from '../test/fakeBridge';
import type { ViewState } from './bridge';
import WebPane from './WebPane';
import { useWebStore } from './webStore';

let box = { x: 10, y: 20, width: 300, height: 200 };
const rect = () => ({ ...box, left: box.x, top: box.y, right: box.x + box.width, bottom: box.y + box.height, toJSON() {} }) as DOMRect;

let bridge: FakeBridge;
beforeEach(() => {
  box = { x: 10, y: 20, width: 300, height: 200 };
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(rect);
  bridge = fakeBridge();
  window.wos = bridge;
});
afterEach(() => {
  delete window.wos;
  vi.restoreAllMocks();
});

const state = (id: string, over: Partial<ViewState> = {}): ViewState => ({
  id, url: 'https://a.test', title: 'A', favicon: null, loading: false, canGoBack: false, canGoForward: false, asleep: false, ...over,
});
const shows = () => bridge.calls['views.show'] ?? [];
const pane = (kind: string) => document.querySelector(`[data-pane-kind="${kind}"]`) as HTMLElement;
const lms = <WebPane viewId="school:browser:t1" workspace="school" url="https://a.test" keepAwake={false} tabsIn="pane" />;

describe('WebPane', () => {
  it('shows its view over its own box', () => {
    render(lms);
    expect(shows()).toEqual([
      [{ id: 'school:browser:t1', workspace: 'school', url: 'https://a.test', rect: { x: 10, y: 20, width: 300, height: 200 }, keepAwake: false, tabsIn: 'pane' }],
    ]);
  });

  it('reports a new box after a resize, and nothing when the box is unchanged', () => {
    render(lms);
    box = { x: 10, y: 20, width: 500.4, height: 260.6 };
    act(() => void window.dispatchEvent(new Event('resize')));
    expect(shows()).toHaveLength(2);
    expect((shows()[1][0] as { rect: unknown }).rect).toEqual({ x: 10, y: 20, width: 500, height: 261 });
    act(() => void window.dispatchEvent(new Event('resize')));
    expect(shows()).toHaveLength(2);
  });

  it('hides its view on unmount', () => {
    const { unmount } = render(lms);
    unmount();
    expect(bridge.calls['views.hide']).toEqual([['school:browser:t1']]);
  });

  it('remembers the last URL from state events and reopens there', () => {
    const { unmount } = render(lms);
    act(() => bridge.emit.view({ type: 'state', state: state('school:browser:t1', { url: 'https://a.test/later', title: 'Later' }) }));
    expect(useWebStore.getState().lastUrl['school:browser:t1']).toBe('https://a.test/later');
    expect(useWebStore.getState().titles['school:browser:t1']).toBe('Later');
    unmount();
    render(lms);
    expect((shows().at(-1)![0] as { url: string }).url).toBe('https://a.test/later');
  });

  it('ignores other views and blank pages', () => {
    render(lms);
    act(() => bridge.emit.view({ type: 'state', state: state('school:browser:t2', { url: 'https://other.test' }) }));
    act(() => bridge.emit.view({ type: 'state', state: state('school:browser:t1', { url: 'about:blank' }) }));
    expect(useWebStore.getState().lastUrl).toEqual({});
  });

  it('a sleeping view says so in its slot until it wakes', () => {
    render(lms);
    act(() => bridge.emit.view({ type: 'state', state: state('school:browser:t1', { asleep: true }) }));
    expect(screen.getByText('Sleeping')).toBeInTheDocument();
    act(() => bridge.emit.view({ type: 'state', state: state('school:browser:t1', { loading: true }) }));
    expect(screen.queryByText('Sleeping')).toBeNull();
  });

  it('is the placeholder without a host', () => {
    delete window.wos;
    render(lms);
    expect(screen.getByText('Live web view arrives with the Electron shell (Phase 2)')).toBeInTheDocument();
  });
});

describe('closing tabs and Workspaces closes their views (Review Focus 3)', () => {
  it('closeTab closes that tab view and forgets it', () => {
    const id = useShellStore.getState().openTab('shopping', { kind: 'browser', title: 'Shop' });
    useWebStore.getState().setLastUrl(`shopping:tab:${id}`, 'https://shop.test');
    useShellStore.getState().closeTab('shopping', id);
    expect(bridge.calls['views.close']).toEqual([[`shopping:tab:${id}`]]);
    expect(useWebStore.getState().lastUrl[`shopping:tab:${id}`]).toBeUndefined();
  });

  it('closeWorkspace closes every view of that Workspace', () => {
    useShellStore.setState({ prereqPassed: ['school'] });
    useShellStore.getState().openWorkspace('school');
    useShellStore.getState().closeWorkspace('school');
    expect(bridge.calls['views.close']).toEqual([['school:']]);
  });
});

describe('Send to agent', () => {
  const openShop = () => {
    useShellStore.setState({ prereqPassed: ['shopping'] });
    useShellStore.getState().openWorkspace('shopping');
    return useShellStore.getState().openTab('shopping', { kind: 'browser', title: 'Mock title', params: { url: 'https://mock.example' } });
  };
  const send = () => {
    fireEvent.contextMenu(screen.getAllByRole('tab')[1]);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Send to agent' }));
  };

  it("sends the view's real title and URL", () => {
    const id = openShop();
    const sendToAgent = vi.fn();
    useProductsStore.setState({ sendToAgent });
    useWebStore.setState({ titles: { [`shopping:tab:${id}`]: 'Real title' }, lastUrl: { [`shopping:tab:${id}`]: 'https://real.test/p' } });
    render(<App />);
    send();
    expect(sendToAgent).toHaveBeenCalledWith({ title: 'Real title', url: 'https://real.test/p' });
  });

  it("falls back to the tab's own title and URL without a host", () => {
    delete window.wos;
    openShop();
    const sendToAgent = vi.fn();
    useProductsStore.setState({ sendToAgent });
    render(<App />);
    send();
    expect(sendToAgent).toHaveBeenCalledWith({ title: 'Mock title', url: 'https://mock.example' });
  });

  it("a browser tab's title follows its page", () => {
    const id = openShop();
    useWebStore.setState({ titles: { [`shopping:tab:${id}`]: 'Real title' } });
    render(<App />);
    expect(screen.getAllByRole('tab')[1]).toHaveTextContent('Real title');
  });
});

describe('panes that become web views', () => {
  it('a browser pane shows its first tab at the configured URL', () => {
    render(<BrowserPane workspaceId="school" paneId="browser" label="LMS" url="https://lms.test" />);
    expect(shows().at(-1)![0]).toMatchObject({ id: 'school:browser:t1', url: 'https://lms.test', tabsIn: 'pane', keepAwake: false });
  });

  it('a browser pane opens and closes in-pane tabs', () => {
    render(<BrowserPane workspaceId="school" paneId="browser" label="LMS" url="https://lms.test" />);
    fireEvent.click(screen.getByRole('button', { name: 'New browser tab' }));
    expect(bridge.calls['views.hide']).toEqual([['school:browser:t1']]);
    expect(shows().at(-1)![0]).toMatchObject({ id: 'school:browser:t2' });
    act(() => bridge.emit.view({ type: 'state', state: state('school:browser:t2', { title: 'Second page' }) }));
    expect(screen.getByRole('button', { name: 'Second page' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close Second page' }));
    expect(bridge.calls['views.close']).toEqual([['school:browser:t2']]);
    expect(shows().at(-1)![0]).toMatchObject({ id: 'school:browser:t1' });
    expect(screen.queryByRole('button', { name: /^Close/ })).toBeNull(); // the last tab stays
  });

  it('a Workspace browser tab takes new tabs only where allowNewTabs is on', () => {
    const tab = { id: 'x1', kind: 'browser' as const, title: 'T', params: { url: 'https://t.test' } };
    const { unmount } = render(<BrowserTab workspaceId="shopping" tab={tab} />);
    expect(shows().at(-1)![0]).toMatchObject({ id: 'shopping:tab:x1', url: 'https://t.test', tabsIn: 'workspace' });
    unmount();
    render(<BrowserTab workspaceId="school" tab={tab} />);
    expect(shows().at(-1)![0]).toMatchObject({ id: 'school:tab:x1', tabsIn: 'none' });
  });

  it("Work's browser tab is a web view with no tabs", () => {
    render(<WorkTabsPane workspaceId="work" paneId="workTabs" url="https://policy.test" />);
    expect(shows().at(-1)![0]).toMatchObject({ id: 'work:workTabs', url: 'https://policy.test', tabsIn: 'none' });
  });

  it('work email is a kept-awake web view once it has a URL', () => {
    render(<EmailPane workspaceId="work" paneId="email" url="https://mail.test" />);
    expect(shows().at(-1)![0]).toMatchObject({ id: 'work:email', url: 'https://mail.test', keepAwake: true, tabsIn: 'none' });
  });

  it('work email asks for its URL when it has none', () => {
    render(<EmailPane workspaceId="work" paneId="email" />);
    expect(screen.getByText('Set the work email address in local.json')).toBeInTheDocument();
    expect(shows()).toEqual([]);
  });

  it('without a host the Work panes stay mock', () => {
    delete window.wos;
    useShellStore.setState({ prereqPassed: ['work'] });
    useShellStore.getState().openWorkspace('work');
    render(<App />);
    expect(within(pane('email')).getByText('View only')).toBeInTheDocument();
    expect(within(pane('workTabs')).getByText('Live web view arrives with the Electron shell (Phase 2)')).toBeInTheDocument();
  });
});
