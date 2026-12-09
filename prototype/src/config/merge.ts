import type { RawConfig } from './schema';

const isPlain = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

type WithId = Record<string, unknown> & { id: string };
const isIdList = (v: unknown): v is WithId[] =>
  Array.isArray(v) && v.length > 0 && v.every((x) => isPlain(x) && typeof x.id === 'string');

/**
 * Plain objects merge recursively. Arrays of objects with string ids (agents, layout children)
 * merge by id: matches merge in place, new ids append. Other arrays and primitives replace.
 * Never mutates `base`.
 */
export function deepMerge<T>(base: T, over: unknown): T {
  if (over === undefined) return base;
  if (isIdList(base) && isIdList(over)) {
    const out: unknown[] = base.map((b) => {
      const o = over.find((x) => x.id === b.id);
      return o ? deepMerge(b, o) : b;
    });
    for (const o of over) if (!base.some((b) => b.id === o.id)) out.push(o);
    return out as T;
  }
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
