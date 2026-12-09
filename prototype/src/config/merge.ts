import type { RawConfig } from './schema';

const isPlain = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Plain objects merge recursively; arrays and primitives in `over` replace. Never mutates `base`. */
export function deepMerge<T>(base: T, over: unknown): T {
  if (over === undefined) return base;
  if (isPlain(base) && isPlain(over)) {
    const out: Record<string, unknown> = { ...base };
    for (const [k, v] of Object.entries(over)) out[k] = k in base ? deepMerge(base[k], v) : v;
    return out as T;
  }
  return over as T;
}

/** `local` is `{ system?, workspaces?: Record<id, partial> }` from the git-ignored local.json. */
export function applyLocalOverrides(raw: RawConfig, local: unknown): RawConfig {
  if (!isPlain(local)) return raw;
  const wsOver = isPlain(local.workspaces) ? local.workspaces : {};
  return {
    system: deepMerge(raw.system, local.system),
    workspaces: raw.workspaces.map((w) => {
      const id = isPlain(w) ? w.id : undefined;
      return typeof id === 'string' && id in wsOver ? deepMerge(w, wsOver[id]) : w;
    }),
  };
}
