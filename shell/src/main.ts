// The Workspace OS shell: one full-screen window whose content is the prototype UI.
// Start it with --ozone-platform=x11 (VMware's clipboard bridge only speaks X11).
import { app, BaseWindow, ipcMain, screen, WebContentsView, type WebContents } from 'electron';
import type { NavCommand, ViewSpec } from '../../prototype/src/host/bridge';
import path from 'node:path';
import { configDir, readLocal, watchLocal } from './config';
import { registerAppProtocol, registerAppScheme } from './protocol';
import { exposeTestHooks } from './testHooks';
import { ViewManager } from './views';

const uiDir = process.env.WOS_UI_DIR ?? path.resolve(__dirname, '../../prototype/dist');
const uiUrl = process.env.WOS_UI_URL ?? 'app://shell/index.html';

registerAppScheme();

const consoleErrors: string[] = [];

function watchConsole(wc: WebContents): void {
  wc.on('console-message', (e) => {
    const ev = e as unknown as { level: string; message: string };
    if (ev.level === 'error') consoleErrors.push(ev.message);
  });
}

/** Main-side handlers that later tasks fill in: each logs once so gaps are visible. */
function stub(channel: string): void {
  let logged = false;
  ipcMain.on(channel, () => {
    if (!logged) console.log(`wos: ${channel} not implemented yet`);
    logged = true;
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
  const views = new ViewManager(win, (ev) => {
    if (!ui.webContents.isDestroyed()) ui.webContents.send('wos:views:event', ev);
  });
  const fromUi = <A extends unknown[]>(fn: (...a: A) => void) => (e: Electron.IpcMainEvent, ...a: A) => {
    if (e.sender === ui.webContents) fn(...a);
  };
  ui.webContents.on('did-navigate', () => views.hideAll()); // a reloaded UI starts with nothing on screen
  ipcMain.on('wos:views:show', fromUi((spec: ViewSpec) => views.show(spec)));
  ipcMain.on('wos:views:hide', fromUi((id: string) => views.hide(id)));
  ipcMain.on('wos:views:close', fromUi((prefix: string) => views.close(prefix)));
  ipcMain.on('wos:views:nav', fromUi((id: string, cmd: NavCommand) => views.nav(id, cmd)));

  ipcMain.handle('wos:apps:list', () => []);
  for (const ch of [
    'views:freeze',
    'system:setVolume', 'system:raise', 'system:setUiScale',
    'apps:launch', 'apps:openInChrome', 'apps:setLocked',
    'overlay:setRegions', 'overlay:setFocusable', 'permissions:answer', 'downloads:show',
  ]) stub(`wos:${ch}`);

  exposeTestHooks({ consoleErrors, win, ui, views });
}

app.whenReady().then(createShell);
app.on('window-all-closed', () => app.quit());
