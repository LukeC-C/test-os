// Real web views: one WebContentsView per pane or tab, placed over the slot the UI reports for it.
import { clipboard, Menu, session, WebContentsView, type BaseWindow, type BrowserWindow, type NavigationEntry, type Session, type WebContents } from 'electron';
import os from 'node:os';
import type { WorkspaceId } from '../../prototype/src/config/schema';
import type { KeyFeedEvent, NavCommand, Rect, ViewEvent, ViewSpec, ViewState } from '../../prototype/src/host/bridge';
import { contextMenuItems } from './contextMenu';
import { scaleRect } from './overlay';
import { isCapturing, setCapturing } from './permissions';
import { pickSleepers, type ViewInfo as SleepInfo } from './sleep';
import { chromeOnlyHost, chromeUserAgent, isShellUrl, matchesPrefix, newWindowAction, paneKey, partitionFor } from './viewPolicy';
import { viewKeyToken } from './viewKeys';

interface Entry {
  /** Null while asleep: the page is closed, and `saved` says where it was. */
  view: WebContentsView | null;
  spec: ViewSpec;
  partition: string;
  /** The UI wants it shown. */
  visible: boolean;
  /** It's actually on screen (not while frozen). */
  drawn: boolean;
  favicon: string | null;
  /** When the UI last stopped showing it. */
  lastVisibleAt: number;
  saved: { url: string; title: string; entries: NavigationEntry[]; index: number } | null;
}

export interface ViewInfo { id: string; visible: boolean; drawn: boolean; asleep: boolean; bounds: Rect; partition: string; url: string }

const SLEEP_CHECK_MS = 30_000;

export interface ViewHooks {
  /** Sets up a Workspace's session the first time a view uses it: permissions and downloads (main.ts). */
  prepareSession?(ses: Session, ws: WorkspaceId): void;
  /** Gives keyboard focus back to the shell UI, for Ctrl+L and Ctrl+F. */
  focusUi?(): void;
  /** A shortcut key pressed in a page (Win, Ctrl, Alt, or anything while Win is held): main passes it to
   *  the UI while the keys daemon is down. */
  viewKey?(e: KeyFeedEvent): void;
  /** Opens a URL in the Workspace's own Chrome (chrome.ts): where Chrome-only hosts go. */
  openInChrome?(ws: WorkspaceId, url: string): void;
  /** Whether Win is held (from the keys feed): Ctrl+wheel is then the volume, not page zoom. */
  winHeld?(): boolean;
  /** The sleep check's clock, memory test and timer; tests replace them. */
  now?(): number;
  memoryLow?(): boolean;
  every?(fn: () => void, ms: number): void;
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
  private sleepAfterMs = 10 * 60_000;
  private chromeOnly: string[] = [];
  private now: () => number;
  private memoryLow: () => boolean;

  constructor(private win: BaseWindow, private send: (e: ViewEvent) => void, private hooks: ViewHooks = {}) {
    this.now = hooks.now ?? Date.now;
    this.memoryLow = hooks.memoryLow ?? (() => os.freemem() / os.totalmem() < 0.15);
    const every = hooks.every ?? ((fn, ms) => void setInterval(fn, ms).unref());
    every(() => this.tick(), SLEEP_CHECK_MS);
  }

  /** Creates the view if needed (or wakes it), places it, and shows it above the shell UI (later, if frozen). */
  show(spec: ViewSpec): void {
    let e = this.views.get(spec.id);
    if (!e) e = this.create(spec);
    e.spec = spec;
    if (!e.view) this.build(e);
    e.view!.setBounds(scaleRect(spec.rect, this.scale));
    e.visible = true;
    e.lastVisibleAt = this.now();
    if (!this.frozen) this.draw(e, true);
  }

  hide(id: string): void {
    const e = this.views.get(id);
    if (!e) return;
    if (e.visible) e.lastVisibleAt = this.now();
    e.visible = false;
    this.draw(e, false);
  }

  /** The configured system.sleepAfterMin, from the UI. */
  setSleepAfter(ms: number): void {
    this.sleepAfterMs = ms;
  }

  /** The configured system.chromeOnly, from the UI. */
  setChromeOnly(hosts: string[]): void {
    this.chromeOnly = hosts;
  }

  /** Sends a Chrome-only URL to the Workspace's Chrome instead (design §7.2). True if it went there. */
  private toChrome(ws: WorkspaceId, url: string): boolean {
    if (!chromeOnlyHost(url, this.chromeOnly)) return false;
    this.hooks.openInChrome?.(ws, url);
    return true;
  }

  /** Top-level navigations and redirects to a Chrome-only host go to Chrome; the page stays where it was. */
  private guardChromeOnly(wc: WebContents, ws: WorkspaceId, onSent?: () => void): void {
    const guard = (ev: { url: string; isMainFrame: boolean; preventDefault(): void }) => {
      if (!ev.isMainFrame || !this.toChrome(ws, ev.url)) return;
      ev.preventDefault();
      onSent?.();
    };
    wc.on('will-navigate', guard);
    wc.on('will-redirect', guard);
  }

  /** The sleep check (design §7.4), every 30 s: puts the views pickSleepers names to sleep. */
  tick(now = this.now(), memoryLow = this.memoryLow()): string[] {
    const infos: SleepInfo[] = [...this.views].map(([id, e]) => ({
      id,
      visible: e.visible,
      lastVisibleAt: e.lastVisibleAt,
      keepAwake: e.spec.keepAwake,
      audible: e.view ? e.view.webContents.isCurrentlyAudible() : false,
      capturing: isCapturing(id),
      asleep: !e.view,
    }));
    const ids = pickSleepers(infos, now, this.sleepAfterMs, memoryLow);
    for (const id of ids) this.sleep(id);
    return ids;
  }

  /** Closes a hidden view's page but keeps its place: its spec, its history, and where it was. */
  sleep(id: string): void {
    const e = this.views.get(id);
    if (!e?.view || e.visible) return;
    const view = e.view;
    const wc = view.webContents;
    if (!wc.isDestroyed()) {
      const h = wc.navigationHistory;
      e.saved = { url: wc.getURL() || e.spec.url, title: wc.getTitle(), entries: h.getAllEntries(), index: h.getActiveIndex() };
    }
    const state: ViewState = wc.isDestroyed()
      ? { id, url: e.spec.url, title: '', favicon: e.favicon, loading: false, canGoBack: false, canGoForward: false, asleep: true }
      : { ...this.stateOf(id, e), loading: false, asleep: true };
    e.view = null;
    e.drawn = false;
    setCapturing(id, false);
    this.win.contentView.removeChildView(view);
    if (!wc.isDestroyed()) wc.close();
    this.send({ type: 'state', state });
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
      [...this.views].filter(([, e]) => e.drawn && e.view).map(async ([id, e]) => {
        try {
          const img = await e.view!.webContents.capturePage();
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
    for (const e of this.views.values()) e.view?.setBounds(scaleRect(e.spec.rect, scale));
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
      if (!e.view) continue;
      this.win.contentView.removeChildView(e.view);
      if (!e.view.webContents.isDestroyed()) e.view.webContents.close();
    }
  }

  nav(id: string, cmd: NavCommand): void {
    const wc = this.views.get(id)?.view?.webContents;
    if (!wc) return;
    switch (cmd.type) {
      case 'go':
        this.load(wc, cmd.url, this.views.get(id)!.spec.workspace);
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
      asleep: !e.view,
      bounds: e.view?.getBounds() ?? scaleRect(e.spec.rect, this.scale),
      partition: e.partition,
      url: e.view ? e.view.webContents.getURL() : (e.saved?.url ?? e.spec.url),
    }));
  }

  contentsOf(id: string): WebContents | undefined {
    return this.views.get(id)?.view?.webContents;
  }

  /** The view id showing `wc`, if it's one of ours (a pop-up isn't). */
  idOf(wc: WebContents | null | undefined): string | undefined {
    if (!wc) return undefined;
    for (const [id, e] of this.views) if (e.view?.webContents === wc) return id;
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
    const entry: Entry = {
      view: null, spec, partition: partitionFor(spec.workspace), visible: false, drawn: false, favicon: null,
      lastVisibleAt: this.now(), saved: null,
    };
    this.views.set(spec.id, entry);
    return entry;
  }

  /**
   * Gives an entry its page: a new one at the spec's URL, or a woken one back where it was, history and
   * all. Hidden views keep Electron's default background throttling (design §7.4).
   */
  private build(entry: Entry): void {
    const { spec, partition } = entry;
    const view = new WebContentsView({
      webPreferences: {
        session: this.sessionFor(partition, spec.workspace),
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        webviewTag: false,
      },
    });
    entry.view = view;
    view.setVisible(false);
    const wc = view.webContents;
    wc.setUserAgent(chromeUserAgent(wc.getUserAgent()));

    const id = spec.id;
    const ws = spec.workspace;
    guardShellOrigin(wc);
    this.guardChromeOnly(wc, ws);

    // New windows (design §7.2): sign-in pop-ups are real windows in this session; new-tab links become
    // tabs where the pane has them, else open in place.
    wc.setWindowOpenHandler((d) => {
      if (isShellUrl(d.url) || this.toChrome(ws, d.url)) return { action: 'deny' };
      const action = newWindowAction(d, entry.spec.tabsIn);
      if (action === 'popup') return { action: 'allow', overrideBrowserWindowOptions: this.popupOptions() };
      if (action === 'tab') this.send({ type: 'newTab', from: id, url: d.url });
      else this.load(wc, d.url, ws);
      return { action: 'deny' };
    });
    wc.on('did-create-window', (child) => this.adoptPopup(child, ws));

    // Right-click: Electron has no menu of its own.
    wc.on('context-menu', (_ev, params) => {
      const items = contextMenuItems(params, {
        openInTab: (url) => this.send({ type: 'newTab', from: id, url }),
        openHere: (url) => this.load(wc, url, ws),
        copyText: (text) => clipboard.writeText(text),
        copyImage: () => wc.copyImageAt(params.x, params.y),
        saveImage: (url) => wc.downloadURL(url),
        nav: (cmd) => this.nav(id, cmd),
      }, { tabs: entry.spec.tabsIn !== 'none', canGoBack: wc.navigationHistory.canGoBack(), canGoForward: wc.navigationHistory.canGoForward() });
      Menu.buildFromTemplate(items).popup({ window: this.win });
    });

    // Browser keys the pane handles itself; the page never sees them. Super combinations are the shell's.
    wc.on('before-input-event', (ev, input) => {
      if (input.type !== 'keyDown' && input.type !== 'keyUp') return;
      // Pages never see Win combos (design §6.4): Win itself, or any key while it's held.
      const token = viewKeyToken(input.code);
      const win = token === 'Super' || input.meta;
      if ((win || token === 'Control' || token === 'Alt') && !input.isAutoRepeat) {
        this.hooks.viewKey?.({ kind: input.type === 'keyDown' ? 'down' : 'up', token });
      }
      if (win) return void ev.preventDefault();
      if (input.type !== 'keyDown') return;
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
    // Ctrl+wheel zooms the page as in a browser, except under Win, where it's the volume.
    wc.on('zoom-changed', (_ev, direction) => {
      if (!this.hooks.winHeld?.()) this.nav(id, { type: 'zoom', step: direction === 'in' ? 1 : -1 });
    });
    // A new page doesn't hold the old one's camera or screen.
    wc.on('did-navigate', () => setCapturing(id, false));

    const emit = () => {
      if (wc.isDestroyed() || this.views.get(id) !== entry || entry.view?.webContents !== wc) return;
      this.send({ type: 'state', state: this.stateOf(id, entry) });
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

    const saved = entry.saved;
    entry.saved = null;
    if (saved && saved.entries.length > 0 && !saved.entries.some((n) => isShellUrl(n.url))) {
      wc.navigationHistory.restore({ entries: saved.entries, index: saved.index }).catch(() => this.load(wc, saved.url, ws));
    } else {
      this.load(wc, saved?.url ?? spec.url, ws);
    }
  }

  private popupOptions(): Electron.BrowserWindowConstructorOptions {
    return {
      parent: this.win,
      autoHideMenuBar: true,
      webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, webviewTag: false },
    };
  }

  /**
   * A pop-up keeps the page rules: no shell origin, and its own pop-ups are pop-ups, links open in place.
   * One that heads for a Chrome-only host goes there and closes.
   */
  private adoptPopup(child: BrowserWindow, ws: WorkspaceId): void {
    const wc = child.webContents;
    wc.setUserAgent(chromeUserAgent(wc.getUserAgent()));
    guardShellOrigin(wc);
    this.guardChromeOnly(wc, ws, () => child.close());
    wc.setWindowOpenHandler((d) => {
      if (isShellUrl(d.url) || this.toChrome(ws, d.url)) return { action: 'deny' };
      if (newWindowAction(d, 'none') === 'popup') return { action: 'allow', overrideBrowserWindowOptions: this.popupOptions() };
      this.load(wc, d.url, ws);
      return { action: 'deny' };
    });
    wc.on('did-create-window', (c) => this.adoptPopup(c, ws));
  }

  private draw(e: Entry, on: boolean): void {
    if (!e.view) {
      e.drawn = false;
      return;
    }
    if (on) {
      e.view.setVisible(true);
      this.win.contentView.addChildView(e.view); // re-adding moves it to the top
    } else {
      e.view.setVisible(false);
    }
    e.drawn = on;
  }

  /** Loads a URL the shell chose (a pane's own, the address bar, a link): Chrome-only ones go to Chrome. */
  private load(wc: WebContents, url: string, ws: WorkspaceId): void {
    if (isShellUrl(url) || this.toChrome(ws, url)) return;
    wc.loadURL(url || 'about:blank').catch(() => {
      /* a failed load shows Chromium's error page; the state event reports it */
    });
  }

  private stateOf(id: string, e: Entry): ViewState {
    const wc = e.view!.webContents;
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
