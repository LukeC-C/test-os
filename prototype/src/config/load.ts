// Builds the live config from the committed JSON plus the git-ignored local.json,
// and re-runs on every edit to those files (Vite HMR).
import { defaultRaw } from './defaults';
import { applyLocalOverrides } from './merge';
import { useConfigStore } from './configStore';

const localFiles = import.meta.glob('./local.json', { eager: true, import: 'default' });
const local = Object.values(localFiles)[0];

useConfigStore.getState().applyRaw(applyLocalOverrides(defaultRaw(), local));

if (import.meta.hot) import.meta.hot.accept();
