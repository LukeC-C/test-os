export interface Axial {
  q: number;
  r: number;
}

const DIRS: Axial[] = [
  { q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: -1 },
  { q: -1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 1 },
];

/** Hex cells in axial coordinates: the center first, then ring 1 (6 cells), ring 2 (12), and so on. */
export function honeycombSlots(n: number): Axial[] {
  const out: Axial[] = [];
  if (n > 0) out.push({ q: 0, r: 0 });
  for (let k = 1; out.length < n; k++) {
    let cur = { q: DIRS[4].q * k, r: DIRS[4].r * k };
    for (let side = 0; side < 6 && out.length < n; side++) {
      for (let step = 0; step < k && out.length < n; step++) {
        out.push(cur);
        cur = { q: cur.q + DIRS[side].q, r: cur.r + DIRS[side].r };
      }
    }
  }
  return out;
}

export function hexDistance(a: Axial, b: Axial): number {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  return (Math.abs(dq) + Math.abs(dq + dr) + Math.abs(dr)) / 2;
}

/** Most used first; ties by name. */
export function rankByUse<T extends { id: string; name: string }>(items: T[], counts: Record<string, number>): T[] {
  return [...items].sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0) || a.name.localeCompare(b.name));
}
