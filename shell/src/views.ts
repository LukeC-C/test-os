// Real web views: one WebContentsView per pane or tab, placed over the slot the UI reports for it.
import { session, WebContentsView, type BaseWindow, type Session, type WebContents } from 'electron';
import type { NavCommand, Rect, ViewEvent, ViewSpec, ViewState } from '../../prototype/src/host/bridge';
import { chromeUserAgent, isShellUrl, matchesPrefix, partitionFor } from './viewPolicy';

interface Entry {
  view: WebContentsView;
  spec: ViewSpec;
  partition: string;
  visible: boolean;
  favicon: string | null;
}

export interface ViewInfo { id: string; visible: boolean; bounds: Rect; partition: string; url: string }

const prepared = new Set<string>();

/** A Workspace's session, set up once: the Chrome user agent for every request it makes. */
function sessionFor(partition: string): Session {
  const ses = session.fromPartition(partition);
  if (!prepared.has(partition)) {
    ses.setUserAgent(chromeUserAgent(ses.getUserAgent()));
    prepared.add(partition);
  }
  return ses;
}

export class ViewManager {
  private views = new Map<string, Entry>();

  constructor(private win: BaseWindow, private send: (e: ViewEvent) => void) {}

  /** Creates the view if needed, places it, shows it, and raises it above the shell UI. */
  show(spec: ViewSpec): void {
    let e = this.views.get(spec.id);
    if (!e) e = this.create(spec);
    e.spec = spec;
    e.view.setBounds(spec.rect);
    e.view.setVisible(true);
    e.visible = true;
    this.win.contentView.addChildView(e.view); // re-adding moves it to the top
  }

  hide(id: string): void {
    const e = this.views.get(id);
    if (!e) return;
    e.view.setVisible(false);
    e.visible = false;
  }

  /** Hides every view: the shell UI reloaded, and its panes will report what to show again. */
  hideAll(): void {
    for (const id of this.views.keys()) this.hide(id);
  }

  /** Closes every view under `prefix` (see matchesPrefix). Its Workspace session and cookies stay. */
  close(prefix: string): void {
    for (const [id, e] of [...this.views]) {
      if (!matchesPrefix(id, prefix)) continue;
      this.views.delete(id);
      this.win.contentView.removeChildView(e.view);
      if (!e.view.webContents.isDestroyed()) e.view.webContents.close();
    }
  }

  nav(id: string, cmd: NavCommand): void {
    const e = this.views.get(id);
    if (!e) return;
    const wc = e.view.webContents;
    switch (cmd.type) {
      case 'go':
        this.load(wc, cmd.url);
        return;
      case 'back':
        if (wc.navigationHistory.canGoBack()) wc.navigationHistory.goBack();
        return;
      case 'forward':
        if (wc.navigationHistory.canGoForward()) wc.navigationHistory.goForward();
        return;
      case 'reload':
        wc.reload();
        return;
      case 'stop':
        wc.stop();
        return;
      case 'zoom':
        wc.setZoomLevel(cmd.step === 0 ? 0 : wc.getZoomLevel() + cmd.step * 0.5);
        return;
      case 'find':
        if (cmd.text) wc.findInPage(cmd.text, { forward: cmd.forward, findNext: true });
        return;
      case 'findStop':
        wc.stopFindInPage('clearSelection');
        return;
    }
  }

  list(): ViewInfo[] {
    return [...this.views.entries()].map(([id, e]) => ({
      id,
      visible: e.visible,
      bounds: e.view.getBounds(),
      partition: e.partition,
      url: e.view.webContents.getURL(),
    }));
  }

  contentsOf(id: string): WebContents | undefined {
    return this.views.get(id)?.view.webContents;
  }

  private create(spec: ViewSpec): Entry {
    const partition = partitionFor(spec.workspace);
    const view = new WebContentsView({
      webPreferences: {
        session: sessionFor(partition),
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        webviewTag: false,
      },
    });
    const entry: Entry = { view, spec, partition, visible: false, favicon: null };
    this.views.set(spec.id, entry);
    const wc = view.webContents;
    wc.setUserAgent(chromeUserAgent(wc.getUserAgent()));

    // The shell's own origin is off limits, whoever starts the navigation (design §7.6).
    const guard = (ev: { preventDefault(): void }, url: string) => {
      if (isShellUrl(url)) ev.preventDefault();
    };
    wc.on('will-navigate', guard);
    wc.on('will-redirect', guard);
    wc.on('will-frame-navigate', (ev) => {
      if (isShellUrl(ev.url)) ev.preventDefault();
    });
    // New-window rules arrive in Task 6; until then a new window opens in place.
    wc.setWindowOpenHandler(({ url }) => {
      this.load(wc, url);
      return { action: 'deny' };
    });

    const emit = () => {
      if (wc.isDestroyed() || this.views.get(spec.id) !== entry) return;
      this.send({ type: 'state', state: this.stateOf(spec.id, entry) });
    };
    wc.on('did-navigate', emit);
    wc.on('did-navigate-in-page', emit);
    wc.on('page-title-updated', emit);
    wc.on('did-start-loading', emit);
    wc.on('did-stop-loading', emit);
    wc.on('page-favicon-updated', (_ev, icons) => {
      entry.favicon = icons[0] ?? null;
      emit();
    });

    this.load(wc, spec.url);
    return entry;
  }

  private load(wc: WebContents, url: string): void {
    if (isShellUrl(url)) return;
    wc.loadURL(url || 'about:blank').catch(() => {
      /* a failed load shows Chromium's error page; the state event reports it */
    });
  }

  private stateOf(id: string, e: Entry): ViewState {
    const wc = e.view.webContents;
    return {
      id,
      url: wc.getURL(),
      title: wc.getTitle(),
      favicon: e.favicon,
      loading: wc.isLoading(),
      canGoBack: wc.navigationHistory.canGoBack(),
      canGoForward: wc.navigationHistory.canGoForward(),
      asleep: false,
    };
  }
}
