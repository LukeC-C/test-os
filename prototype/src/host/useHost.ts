import type { WosBridge } from './bridge';

/** The Electron shell's bridge, or null in a plain browser and in tests. */
export const getHost = (): WosBridge | null => (typeof window !== 'undefined' && window.wos) || null;

export const isShell = (): boolean => getHost() !== null;
