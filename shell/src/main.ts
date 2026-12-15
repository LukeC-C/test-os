// The Workspace OS shell: one full-screen window whose content is the prototype UI.
// Start it with --ozone-platform=x11 (VMware's clipboard bridge only speaks X11).
import { app, BaseWindow, ipcMain, screen, session, WebContentsView, type BrowserWindow, type WebContents } from 'electron';
import type { KeyFeedEvent, LockedSet, NavCommand, Permission, Rect, ViewSpec } from '../../prototype/src/host/bridge';
import type { WorkspaceId } from '../../prototype/src/config/schema';
import { workspaceIds } from '../../prototype/src/config/workspaceIds';
import { LAUNCHER_NAME, launcherWindowOptions, OVERLAY_NAME, overlayShapes, overlayWindowOptions, setRegions } from './overlay';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { launchApp, listApps } from './apps';
import { openInChrome } from './chrome';
import { configDir, readLocal, watchLocal } from './config';
import { connectKeysFeed, keysSocketPath } from './keysFeed';
import { isAskedPermission, PagePolicies } from './pagePolicies';
import { registerAppProtocol, registerAppScheme } from './protocol';
import { busctl, isLockedSet, lockApplier } from './kwinLocks';
import { exposeTestHooks } from './testHooks';
import { uiMayNavigate } from './uiNavigation';
import { ViewManager } from './views';
import { startVolume } from './volume';

const uiDir = process.env.WOS_UI_DIR ?? path.resolve(__dirname, '../../prototype/dist');
const uiUrl = process.env.WOS_UI_URL ?? 'app://shell/index.html';

registerAppScheme();
// Screen share through Plasma's portal (PipeWire) when the session is Wayland; X11 capture otherwise.
app.commandLine.appendSwitch('enable-features', 'WebRTCPipeWireCapturer');
// Risk check 1: Chromium drew in software on VMware's SVGA3D driver, though KWin uses it fine. Its GPU
// blocklist is the usual reason; chrome://gpu in the risk check shows what's left if this isn't enough.
app.commandLine.appendSwitch('ignore-gpu-blocklist');

const consoleErrors: string[] = [];

function watchConsole(wc: WebContents): void {
  wc.on('console-message', (e) => {
    const ev = e as unknown as { level: string; message: string };
    if (ev.level === 'error') consoleErrors.push(ev.message);
  });
}

function createShell(): void {
  registerAppProtocol(uiDir);
  const bounds = screen.getPrimaryDisplay().bounds;
  const win = new BaseWindow({
    ...bounds,
    title: 'Workspace OS',
    frame: false,
    fullscreen: true,
    backgroundColor: '#0e0f11',
  });

  const ui = new WebContentsView({
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true },
  });
  win.contentView.addChildView(ui);
  const fit = () => {
    const { width, height } = win.getContentBounds();
    ui.setBounds({ x: 0, y: 0, width, height });
  };
  fit();
  win.on('resize', fit);

  // The shell is the desktop: if its window is closed (Alt+F4) or its page dies, exit non-zero so the
  // wos-shell service restarts it, rather than leaving a dead window or none.
  win.on('closed', () => {
    if (!quitting) app.exit(1);
  });
  ui.webContents.on('render-process-gone', (_e, details) => {
    if (quitting) return;
    console.log(`wos: shell UI stopped (${details.reason}); exiting so the service restarts the shell`);
    app.exit(1);
  });

  // The UI page never goes anywhere else (a link or file dropped on it would replace the shell and get
  // the bridge); reloads of the UI itself still work.
  ui.webContents.on('will-navigate', (e) => {
    if (!uiMayNavigate(e.url, uiUrl)) e.preventDefault();
  });

  watchConsole(ui.webContents);
  ui.webContents.on('did-finish-load', () => console.log('wos: ui ready'));
  ui.webContents.loadURL(uiUrl);

  // local.json: read synchronously before the UI's first render, then pushed again on every edit.
  const dir = configDir();
  ipcMain.on('wos:config:initial', (e) => {
    e.returnValue = readLocal(dir);
  });
  const stopWatch = watchLocal(dir, () => {
    const { local, error } = readLocal(dir);
    if (!ui.webContents.isDestroyed()) ui.webContents.send('wos:config:local', local, error);
  });
  app.on('will-quit', stopWatch);
  // Web views. Only the shell UI may drive them: web pages have no bridge, but check the sender anyway.
  const toUi = (channel: string, payload: unknown) => {
    if (!ui.webContents.isDestroyed()) ui.webContents.send(channel, payload);
  };
  // Keys (design §6.4): the daemon's feed goes to the UI. While it's down, main passes on the shortcut keys
  // pressed in web views instead (the UI's own DOM handling covers the shell UI).
  let keysUp = false;
  let winHeld = false;
  const feed = (e: KeyFeedEvent) => {
    if (e.kind === 'status') {
      keysUp = e.connected;
      winHeld = false;
    } else if (e.kind !== 'wheel' && e.token === 'Super') {
      winHeld = e.kind === 'down';
    }
    toUi('wos:keys:event', e);
  };
  const stopKeys = connectKeysFeed(keysSocketPath(), feed);
  app.on('will-quit', stopKeys);

  const policies = new PagePolicies(path.join(app.getPath('userData'), 'permissions.json'), toUi, (wc) => views.idOf(wc));
  const views = new ViewManager(win, (ev) => toUi('wos:views:event', ev), {
    prepareSession: (ses, ws) => policies.prepare(ses, ws),
    focusUi: () => ui.webContents.focus(),
    viewKey: (e) => {
      if (keysUp) return;
      feed(e);
      // Chromium drops a page's key events after one we block until the next press, so Win's release
      // would never arrive: give the keyboard to the shell UI, whose own handling sees the rest.
      if (e.kind === 'down' && e.token === 'Super') ui.webContents.focus();
    },
    winHeld: () => winHeld,
    openInChrome: (ws, url) => void openInChrome(ws, url),
    // Tests drive the sleep check themselves (__wos.views.tick), with their own clock.
    ...(process.env.WOS_TEST === '1' ? { every: () => {} } : {}),
  });
  const fromUi = <A extends unknown[]>(fn: (...a: A) => void) => (e: Electron.IpcMainEvent, ...a: A) => {
    if (e.sender === ui.webContents) fn(...a);
  };
  // A reloaded UI starts with nothing on screen and no prompts.
  ui.webContents.on('did-navigate', () => {
    views.hideAll();
    policies.dropPending();
  });
  ipcMain.on('wos:views:show', fromUi((spec: ViewSpec) => views.show(spec)));
  ipcMain.on('wos:views:hide', fromUi((id: string) => views.hide(id)));
  ipcMain.on('wos:views:close', fromUi((prefix: string) => views.close(prefix)));
  ipcMain.on('wos:views:nav', fromUi((id: string, cmd: NavCommand) => views.nav(id, cmd)));
  ipcMain.on('wos:views:freeze', fromUi((on: boolean) => void views.freeze(on)));
  ipcMain.on('wos:system:setSleepAfterMin', fromUi((min: number) => {
    if (Number.isInteger(min) && min >= 1) views.setSleepAfter(min * 60_000);
  }));
  ipcMain.on('wos:system:setChromeOnly', fromUi((hosts: string[]) => {
    if (Array.isArray(hosts) && hosts.length <= 200 && hosts.every((h) => typeof h === 'string' && h.length <= 253)) views.setChromeOnly(hosts);
  }));
  ipcMain.on('wos:permissions:answer', fromUi((id: number, allow: boolean) => policies.answer(id, allow === true)));
  ipcMain.on('wos:permissions:forget', fromUi((ws: WorkspaceId, origin: string, permission: Permission) => {
    if (!workspaceIds.includes(ws) || typeof origin !== 'string' || !isAskedPermission(permission)) return;
    policies.forget(ws, origin, permission);
  }));
  ipcMain.on('wos:downloads:show', fromUi((file: string) => policies.showInFolder(file)));
  policies.prepareUi(session.defaultSession);
  ipcMain.on('wos:downloads:savePdf', fromUi((name: string, html: string) => {
    if (typeof name !== 'string' || typeof html !== 'string') return;
    policies.savePdf(name, html).catch((err: Error) => console.log(`wos: could not save the PDF: ${err.message}`));
  }));

  // The overlay and launcher windows: the UI opens them itself (window.open, same origin) and renders
  // into them. Nothing else may open a window from the shell UI.
  let overlay: BrowserWindow | null = null;
  let launcher: BrowserWindow | null = null;
  let regions: Rect[] = [];
  let uiScale = 1;
  let launcherOpen = false;
  let shellHadFocus = false;
  const live = (w: BrowserWindow | null): w is BrowserWindow => !!w && !w.isDestroyed();
  const floatOptions = (name: string) => {
    const display = screen.getPrimaryDisplay().bounds;
    if (name === OVERLAY_NAME) return overlayWindowOptions(display);
    if (name === LAUNCHER_NAME) return launcherWindowOptions(display);
    return null;
  };
  ui.webContents.setWindowOpenHandler(({ frameName }) => {
    const options = floatOptions(frameName);
    return options ? { action: 'allow', overrideBrowserWindowOptions: options } : { action: 'deny' };
  });
  ui.webContents.on('did-create-window', (child, { frameName }) => {
    if (!floatOptions(frameName)) return void child.destroy();
    child.setAlwaysOnTop(true, 'screen-saver');
    child.setVisibleOnAllWorkspaces(true);
    child.webContents.setZoomFactor(uiScale);
    child.on('page-title-updated', (ev) => ev.preventDefault()); // keep the title KWin's rules match
    if (frameName === OVERLAY_NAME) {
      overlay?.destroy();
      overlay = child;
      setRegions(child, regions, uiScale);
      child.on('closed', () => {
        if (overlay === child) overlay = null;
      });
    } else {
      launcher?.destroy();
      launcher = child;
      if (launcherOpen) showLauncher();
      child.on('closed', () => {
        if (launcher === child) launcher = null;
      });
    }
  });
  ipcMain.on('wos:overlay:setRegions', fromUi((rects: Rect[]) => {
    regions = rects;
    if (overlay && !overlay.isDestroyed()) setRegions(overlay, rects, uiScale);
  }));
  // The floating UI wants the keyboard: that's the launcher (design §6.8), which has its own window since
  // the overlay can never take focus on X11. Hiding it hands the keyboard back to the shell if that is
  // where it was; otherwise KWin gives it to the window below, the app the person was in.
  function showLauncher(): void {
    if (!live(launcher)) return;
    launcher.show();
    launcher.focus();
    launcher.webContents.focus();
  }
  ipcMain.on('wos:overlay:setFocusable', fromUi((on: boolean) => {
    if ((on === true) === launcherOpen) return;
    launcherOpen = on === true;
    if (launcherOpen) {
      shellHadFocus = win.isFocused();
      return showLauncher();
    }
    if (live(launcher)) launcher.hide();
    if (shellHadFocus) {
      win.focus();
      ui.webContents.focus();
    }
  }));
  // A reloaded UI starts with the launcher shut.
  ui.webContents.on('did-navigate', () => {
    launcherOpen = false;
    if (live(launcher)) launcher.hide();
  });

  // UI scale: the UI and the overlay zoom; every rectangle from the UI is in CSS pixels.
  ipcMain.on('wos:system:setUiScale', fromUi((scale: number) => {
    if (!(scale >= 0.5 && scale <= 3)) return;
    uiScale = scale;
    ui.webContents.setZoomFactor(scale);
    if (live(overlay)) {
      overlay.webContents.setZoomFactor(scale);
      setRegions(overlay, regions, scale);
    }
    if (live(launcher)) launcher.webContents.setZoomFactor(scale);
    views.setScale(scale);
  }));

  // The display changed size (the VMware window was resized): every window takes the new bounds.
  screen.on('display-metrics-changed', () => {
    const b = screen.getPrimaryDisplay().bounds;
    win.setBounds(b);
    if (live(overlay)) overlay.setBounds(b);
    if (live(launcher)) {
      const o = launcherWindowOptions(b);
      launcher.setBounds({ x: o.x!, y: o.y!, width: o.width!, height: o.height! });
    }
  });

  // Real volume through wpctl; changes made elsewhere come back to the HUD.
  const volume = startVolume((pct) => toUi('wos:system:volume', pct));
  ipcMain.on('wos:system:setVolume', fromUi((pct: number) => {
    if (typeof pct === 'number' && Number.isFinite(pct)) void volume.set(pct);
  }));
  app.on('will-quit', () => volume.stop());

  // A (re)loaded UI hears where the keys feed and the volume stand; the preload keeps both for the UI's
  // listeners, which subscribe later.
  ui.webContents.on('dom-ready', () => {
    toUi('wos:keys:event', { kind: 'status', connected: keysUp });
    const v = volume.current();
    if (v !== null) toUi('wos:system:volume', v);
  });

  // Going Home brings the shell in front of native apps (design §6.3); KWin's rule lets it take focus.
  let raiseCount = 0;
  ipcMain.on('wos:system:raise', fromUi(() => {
    win.show();
    win.moveTop();
    win.focus();
    ui.webContents.focus();
    raiseCount++;
  }));

  // Native apps and the Chrome fallback (design §6.2, §6.4).
  let lockedNow: LockedSet = { desktop: [], wmClass: [] };
  ipcMain.handle('wos:apps:list', (e) => (e.sender === ui.webContents ? listApps() : []));
  ipcMain.on('wos:apps:launch', fromUi((id: string) => void launchApp(id, listApps, spawn, (x) => lockedNow.desktop.includes(x))));
  ipcMain.on('wos:apps:openInChrome', fromUi((ws: string, url: string) => void openInChrome(ws, url)));

  // Locks on native apps (design §6.8): KWin hides locked Workspaces' windows. The first set after start
  // also brings back anything a lock that ended while the shell was down left hidden.
  const applyLocks = lockApplier({
    run: busctl,
    dir: process.env.XDG_RUNTIME_DIR || app.getPath('temp'),
    known: () => {
      const apps = listApps();
      const classes = [...workspaceIds.map((ws) => `wos-chrome-${ws}`), ...apps.flatMap((a) => (a.wmClass ? [a.wmClass] : []))];
      return { desktop: apps.map((a) => a.id), wmClass: classes };
    },
  });
  let lockWarned = false;
  ipcMain.on('wos:apps:setLocked', fromUi((set: unknown) => {
    if (!isLockedSet(set)) return;
    lockedNow = set;
    applyLocks(set).catch((err: Error) => {
      if (!lockWarned) console.log(`wos: could not apply locks to native apps: ${err.message}`);
      lockWarned = true;
    });
  }));

  exposeTestHooks({ consoleErrors, win, ui, views, overlayShapes, get raiseCount() { return raiseCount; } });
}

let quitting = false;
app.on('before-quit', () => {
  quitting = true;
});
app.whenReady().then(createShell);
app.on('window-all-closed', () => app.quit());
