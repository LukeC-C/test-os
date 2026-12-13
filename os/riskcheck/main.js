// Workspace OS risk check (design §6.7): one window that shows whether each risky
// piece works on this VM. Plain JS, no build step. Run: electron --ozone-platform=x11 main.js
const { app, BrowserWindow, ipcMain, clipboard, session } = require('electron');
const { execFile } = require('child_process');
const path = require('path');

// Present as ordinary Chrome: drop the app-name and Electron tokens from the user agent.
function chromeUserAgent(ua) {
  return ua
    .replace(/ Electron\/\S+/, '')
    .replace(/\(KHTML, like Gecko\) .*?Chrome\//, '(KHTML, like Gecko) Chrome/');
}

function kwinRenderer() {
  return new Promise((resolve) => {
    execFile(
      'busctl',
      ['--user', 'call', 'org.kde.KWin', '/KWin', 'org.kde.KWin', 'supportInformation'],
      { timeout: 5000, maxBuffer: 4 * 1024 * 1024 },
      (err, stdout) => {
        if (err) return resolve(`unavailable (${err.code || err.message})`);
        // busctl prints one escaped string; split on literal \n sequences.
        const line = stdout.split(/\\n|\n/).find((l) => /OpenGL renderer/i.test(l));
        resolve(line ? line.replace(/^.*OpenGL renderer[^:]*:\s*/i, '').trim() : 'no OpenGL renderer line');
      },
    );
  });
}

ipcMain.handle('graphics', async () => ({
  renderer: await kwinRenderer(),
  gpu: app.getGPUFeatureStatus(),
}));

ipcMain.handle('copy', (_e, text) => {
  clipboard.writeText(String(text));
  return true;
});

ipcMain.handle('signin', (_e, url) => {
  const ses = session.fromPartition('persist:riskcheck');
  ses.setUserAgent(chromeUserAgent(ses.getUserAgent()));
  const win = new BrowserWindow({
    width: 1000,
    height: 800,
    title: 'Risk check sign-in',
    webPreferences: { partition: 'persist:riskcheck', sandbox: true, contextIsolation: true },
  });
  win.webContents.setWindowOpenHandler(() => ({
    action: 'allow',
    overrideBrowserWindowOptions: { webPreferences: { partition: 'persist:riskcheck', sandbox: true } },
  }));
  win.loadURL(String(url));
  return true;
});

app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 1100,
    height: 900,
    title: 'Workspace OS risk check',
    // Local diagnostic page only: it needs Node to list the shared folder.
    webPreferences: { nodeIntegration: true, contextIsolation: false },
  });
  win.loadFile(path.join(__dirname, 'index.html'));
});

app.on('window-all-closed', () => app.quit());
