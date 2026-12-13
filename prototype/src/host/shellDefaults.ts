/**
 * What changes when the UI runs inside the shell (any host), applied under the owner's local.json:
 * real data only (no mock agents or sample seeds), and the Windows key as Super.
 */
export const SHELL_DEFAULTS = { system: { demo: false, superKey: 'Meta' } } as const;
