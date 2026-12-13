// Builds the live config. In the browser: the committed JSON plus the git-ignored local.json, re-run on
// every edit to those files (Vite HMR). In the shell: the committed JSON, then the shell defaults, then
// the owner's runtime local.json, re-applied whenever the shell sees that file change.
import { getHost } from '../host/useHost';
import type { WosBridge } from '../host/bridge';
import { SHELL_DEFAULTS } from '../host/shellDefaults';
import { defaultRaw } from './defaults';
import { applyLocalOverrides } from './merge';
import { useConfigStore } from './configStore';

const localFiles = import.meta.glob('./local.json', { eager: true, import: 'default' });
const bundledLocal = Object.values(localFiles)[0];

const withShell = (local: unknown) => applyLocalOverrides(applyLocalOverrides(defaultRaw(), SHELL_DEFAULTS), local);

/** Applies the config now and keeps it current. Returns a stop function (a no-op without a host). */
export function startConfig(host: WosBridge | null = getHost()): () => void {
  const store = useConfigStore.getState();
  if (!host) {
    store.applyRaw(applyLocalOverrides(defaultRaw(), bundledLocal));
    return () => {};
  }
  const first = host.config.initial();
  store.applyRaw(withShell(first.local));
  if (first.error) store.reportError(first.error);
  return host.config.onLocal((local, error) => {
    if (error) useConfigStore.getState().reportError(error);
    else useConfigStore.getState().applyRaw(withShell(local));
  });
}

startConfig();

if (import.meta.hot) import.meta.hot.accept();
