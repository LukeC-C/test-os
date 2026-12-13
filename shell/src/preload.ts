// Exposes window.wos to the shell UI (and only the shell UI): every bridge method is an IPC
// message on a wos:<area>:<method> channel; events from main arrive on wos:<area>:<event>.
import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import type { WosBridge } from '../../prototype/src/host/bridge';

const send = (channel: string) => (...args: unknown[]) => ipcRenderer.send(channel, ...args);

function listen<T extends unknown[]>(channel: string, cb: (...args: T) => void): () => void {
  const handler = (_e: IpcRendererEvent, ...args: unknown[]) => cb(...(args as T));
  ipcRenderer.on(channel, handler);
  return () => void ipcRenderer.removeListener(channel, handler);
}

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
  keys: { onEvent: (cb) => listen('wos:keys:event', cb) },
  system: {
    setVolume: send('wos:system:setVolume'),
    onVolume: (cb) => listen('wos:system:volume', cb),
    raise: send('wos:system:raise'),
    setUiScale: send('wos:system:setUiScale'),
    setSleepAfterMin: send('wos:system:setSleepAfterMin'),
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
  },
  downloads: { onDone: (cb) => listen('wos:downloads:done', cb), show: send('wos:downloads:show') },
};

contextBridge.exposeInMainWorld('wos', bridge);
