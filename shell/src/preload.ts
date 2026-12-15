// Exposes window.wos to the shell UI (and only the shell UI): every bridge method is an IPC
// message on a wos:<area>:<method> channel; events from main arrive on wos:<area>:<event>.
import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import type { KeyFeedEvent, WosBridge } from '../../prototype/src/host/bridge';

const send = (channel: string) => (...args: unknown[]) => ipcRenderer.send(channel, ...args);

function listen<T extends unknown[]>(channel: string, cb: (...args: T) => void): () => void {
  const handler = (_e: IpcRendererEvent, ...args: unknown[]) => cb(...(args as T));
  ipcRenderer.on(channel, handler);
  return () => void ipcRenderer.removeListener(channel, handler);
}

// Main says where the keys feed and the volume stand as the page loads, before the UI subscribes: keep
// the latest of each and replay it to a new listener.
let keyStatus: KeyFeedEvent | null = null;
let volumeNow: number | null = null;
ipcRenderer.on('wos:keys:event', (_e, ev: KeyFeedEvent) => {
  if (ev?.kind === 'status') keyStatus = ev;
});
ipcRenderer.on('wos:system:volume', (_e, v: number) => {
  volumeNow = v;
});
const replay = <T>(value: T | null, cb: (v: T) => void) => {
  if (value !== null) queueMicrotask(() => cb(value));
};

const bridge: WosBridge = {
  config: {
    initial: () => ipcRenderer.sendSync('wos:config:initial'),
    onLocal: (cb) => listen('wos:config:local', cb),
  },
  views: {
    show: send('wos:views:show'),
    hide: send('wos:views:hide'),
    close: send('wos:views:close'),
    nav: send('wos:views:nav'),
    freeze: send('wos:views:freeze'),
    onEvent: (cb) => listen('wos:views:event', cb),
  },
  keys: {
    // The UI subscribes after main has said where the feed stands: replay that.
    onEvent: (cb) => {
      const off = listen('wos:keys:event', cb);
      replay(keyStatus, cb);
      return off;
    },
  },
  system: {
    setVolume: send('wos:system:setVolume'),
    onVolume: (cb) => {
      const off = listen('wos:system:volume', cb);
      replay(volumeNow, cb);
      return off;
    },
    raise: send('wos:system:raise'),
    setUiScale: send('wos:system:setUiScale'),
    setSleepAfterMin: send('wos:system:setSleepAfterMin'),
    setChromeOnly: send('wos:system:setChromeOnly'),
  },
  apps: {
    list: () => ipcRenderer.invoke('wos:apps:list'),
    launch: send('wos:apps:launch'),
    openInChrome: send('wos:apps:openInChrome'),
    setLocked: send('wos:apps:setLocked'),
  },
  overlay: { setRegions: send('wos:overlay:setRegions'), setFocusable: send('wos:overlay:setFocusable') },
  permissions: {
    onRequest: (cb) => listen('wos:permissions:request', cb),
    answer: send('wos:permissions:answer'),
    onBlocked: (cb) => listen('wos:permissions:blocked', cb),
    forget: send('wos:permissions:forget'),
  },
  downloads: { onDone: (cb) => listen('wos:downloads:done', cb), show: send('wos:downloads:show'), savePdf: send('wos:downloads:savePdf') },
};

contextBridge.exposeInMainWorld('wos', bridge);
