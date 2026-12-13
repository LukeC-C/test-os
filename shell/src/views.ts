// Real web views: one WebContentsView per pane or tab, placed over the slot the UI reports for it.
import { session, WebContentsView, type BaseWindow, type Session, type WebContents } from 'electron';
import type { NavCommand, Rect, ViewEvent, ViewSpec, ViewState } from '../../prototype/src/host/bridge';
import { scaleRect } from './overlay';
import { chromeUserAgent, isShellUrl, matchesPrefix, partitionFor } from './viewPolicy';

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
  private frozen = false;
  private freezeGen = 0;
  private scale = 1;

  constructor(private win: BaseWindow, private send: (e: ViewEvent) => void) {}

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
    const entry: Entry = { view, spec, partition, visible: false, drawn: false, favicon: null };
    view.setVisible(false);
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
