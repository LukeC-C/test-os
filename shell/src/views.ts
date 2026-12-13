// Real web views: one WebContentsView per pane or tab, placed over the slot the UI reports for it.
import { session, WebContentsView, type BaseWindow, type BrowserWindow, type Session, type WebContents } from 'electron';
import type { WorkspaceId } from '../../prototype/src/config/schema';
import type { NavCommand, Rect, ViewEvent, ViewSpec, ViewState } from '../../prototype/src/host/bridge';
import { scaleRect } from './overlay';
import { setCapturing } from './permissions';
import { chromeUserAgent, isShellUrl, matchesPrefix, newWindowAction, paneKey, partitionFor } from './viewPolicy';

interface Entry {
  view: WebContentsView;
  spec: ViewSpec;
  partition: string;
  /** The UI wants it shown. */
  visible: boolean;
  /** It's actually on screen (not while frozen). */
  drawn: boolean;
  favicon: string | null;
}

export interface ViewInfo { id: string; visible: boolean; drawn: boolean; bounds: Rect; partition: string; url: string }

export interface ViewHooks {
  /** Sets up a Workspace's session the first time a view uses it: permissions and downloads (main.ts). */
  prepareSession?(ses: Session, ws: WorkspaceId): void;
  /** Gives keyboard focus back to the shell UI, for Ctrl+L and Ctrl+F. */
  focusUi?(): void;
}

/** Guards a page against the shell's own origin, whoever starts the navigation (design §7.6). */
function guardShellOrigin(wc: WebContents): void {
  const guard = (ev: { preventDefault(): void }, url: string) => {
    if (isShellUrl(url)) ev.preventDefault();
  };
  wc.on('will-navigate', guard);
  wc.on('will-redirect', guard);
  wc.on('will-frame-navigate', (ev) => {
    if (isShellUrl(ev.url)) ev.preventDefault();
  });
}

export class ViewManager {
  private views = new Map<string, Entry>();
  private prepared = new Set<string>();
  private frozen = false;
  private freezeGen = 0;
  private scale = 1;

  constructor(private win: BaseWindow, private send: (e: ViewEvent) => void, private hooks: ViewHooks = {}) {}

  /** Creates the view if needed, places it, and shows it above the shell UI (later, if frozen). */
  show(spec: ViewSpec): void {
    let e = this.views.get(spec.id);
    if (!e) e = this.create(spec);
    e.spec = spec;
    e.view.setBounds(scaleRect(spec.rect, this.scale));
    e.visible = true;
    if (!this.frozen) this.draw(e, true);
  }

  hide(id: string): void {
    const e = this.views.get(id);
    if (!e) return;
    e.visible = false;
    this.draw(e, false);
  }

  /**
   * Modal states (design §7.5): web views draw above all shell HTML, so while a menu or blur is up each
   * shown view is captured, the picture goes to the UI to stand in its slot, and the view is hidden.
   */
  async freeze(on: boolean): Promise<void> {
    this.frozen = on;
    const gen = ++this.freezeGen;
    const current = () => gen === this.freezeGen;
    if (!on) {
      for (const e of this.views.values()) if (e.visible) this.draw(e, true);
      return;
    }
    await Promise.all(
      [...this.views].filter(([, e]) => e.drawn).map(async ([id, e]) => {
        try {
          const img = await e.view.webContents.capturePage();
          if (current() && !img.isEmpty()) this.send({ type: 'snapshot', id, dataUrl: img.toDataURL() });
        } catch {
          /* a view that can't be captured just leaves its slot empty */
        }
        if (current()) this.draw(e, false);
      }),
    );
  }

  /** The UI's zoom: rectangles arrive in CSS pixels and are placed in window pixels. */
  setScale(scale: number): void {
    this.scale = scale;
    for (const e of this.views.values()) e.view.setBounds(scaleRect(e.spec.rect, scale));
  }

  /** Hides every view: the shell UI reloaded, and its panes will report what to show again. */
  hideAll(): void {
    this.frozen = false;
    this.freezeGen++;
    for (const id of this.views.keys()) this.hide(id);
  }

  /** Closes every view under `prefix` (see matchesPrefix). Its Workspace session and cookies stay. */
  close(prefix: string): void {
    for (const [id, e] of [...this.views]) {
      if (!matchesPrefix(id, prefix)) continue;
      this.views.delete(id);
      setCapturing(id, false);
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
      drawn: e.drawn,
      bounds: e.view.getBounds(),
      partition: e.partition,
      url: e.view.webContents.getURL(),
    }));
  }

  contentsOf(id: string): WebContents | undefined {
    return this.views.get(id)?.view.webContents;
  }

  /** The view id showing `wc`, if it's one of ours (a pop-up isn't). */
  idOf(wc: WebContents | null | undefined): string | undefined {
    if (!wc) return undefined;
    for (const [id, e] of this.views) if (e.view.webContents === wc) return id;
    return undefined;
  }

  /** A Workspace's session, set up once: the Chrome user agent, then main's handlers. */
  private sessionFor(partition: string, ws: WorkspaceId): Session {
    const ses = session.fromPartition(partition);
    if (!this.prepared.has(partition)) {
      ses.setUserAgent(chromeUserAgent(ses.getUserAgent()));
      this.hooks.prepareSession?.(ses, ws);
      this.prepared.add(partition);
    }
    return ses;
  }

  private create(spec: ViewSpec): Entry {
    const partition = partitionFor(spec.workspace);
    const view = new WebContentsView({
      webPreferences: {
        session: this.sessionFor(partition, spec.workspace),
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        webviewTag: false,
      },
    });
    const entry: Entry = { view, spec, partition, visible: false, drawn: false, favicon: null };
    view.setVisible(false);
    this.views.set(spec.id, entry);
    const wc = view.webContents;
    wc.setUserAgent(chromeUserAgent(wc.getUserAgent()));

    const id = spec.id;
    guardShellOrigin(wc);

    // New windows (design §7.2): sign-in pop-ups are real windows in this session; new-tab links become
    // tabs where the pane has them, else open in place.
    wc.setWindowOpenHandler((d) => {
      if (isShellUrl(d.url)) return { action: 'deny' };
      const action = newWindowAction(d, entry.spec.tabsIn);
      if (action === 'popup') return { action: 'allow', overrideBrowserWindowOptions: this.popupOptions() };
      if (action === 'tab') this.send({ type: 'newTab', from: id, url: d.url });
      else this.load(wc, d.url);
      return { action: 'deny' };
    });
    wc.on('did-create-window', (child) => this.adoptPopup(child));

    // Browser keys the pane handles itself; the page never sees them. Super combinations are the shell's.
    wc.on('before-input-event', (ev, input) => {
      if (input.type !== 'keyDown' || input.meta) return;
      const k = paneKey(input);
      if (!k) return;
      ev.preventDefault();
      if (k === 'focusAddress' || k === 'find') {
        this.hooks.focusUi?.();
        this.send({ type: 'command', id, command: k });
      } else {
        this.nav(id, k);
      }
    });
    // A new page doesn't hold the old one's camera or screen.
    wc.on('did-navigate', () => setCapturing(id, false));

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

  private popupOptions(): Electron.BrowserWindowConstructorOptions {
    return {
      parent: this.win,
      autoHideMenuBar: true,
      webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, webviewTag: false },
    };
  }

  /** A pop-up keeps the page rules: no shell origin, and its own pop-ups are pop-ups, links open in place. */
  private adoptPopup(child: BrowserWindow): void {
    const wc = child.webContents;
    wc.setUserAgent(chromeUserAgent(wc.getUserAgent()));
    guardShellOrigin(wc);
    wc.setWindowOpenHandler((d) => {
      if (isShellUrl(d.url)) return { action: 'deny' };
      if (newWindowAction(d, 'none') === 'popup') return { action: 'allow', overrideBrowserWindowOptions: this.popupOptions() };
      this.load(wc, d.url);
      return { action: 'deny' };
    });
    wc.on('did-create-window', (c) => this.adoptPopup(c));
  }

  private draw(e: Entry, on: boolean): void {
    if (on) {
      e.view.setVisible(true);
      this.win.contentView.addChildView(e.view); // re-adding moves it to the top
    } else {
      e.view.setVisible(false);
    }
    e.drawn = on;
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
