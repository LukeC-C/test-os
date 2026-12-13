import type { AppItem } from '../mock/apps';
import { honeycombSlots } from '../music/honeycomb';

export interface PlacedIcon {
  appId: string;
  x: number; // center
  y: number; // center
  size: number;
}

export interface ClusterLayout {
  center: PlacedIcon[];
  groups: { scale: number; icons: PlacedIcon[] }[];
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const BASE = 56;
const CENTER_SCALE = 1.2;
const PAD = 24;
const MARGIN = 24;
const TRIES = 200;
const CANDIDATES = 12; // valid spots compared per group; the one nearest the centre wins → spreads outward

const isGame = (a: AppItem) => a.source !== 'app';

/** Discord, Gmail, Chrome and the 3 most recently played games (spec §9.3). Chrome's desktop file is google-chrome. */
export function centerSet(apps: AppItem[]): AppItem[] {
  const fixed = [['discord'], ['gmail'], ['chrome', 'google-chrome']]
    .map((ids) => apps.find((a) => ids.includes(a.id)))
    .filter((a): a is AppItem => !!a);
  const games = apps
    .filter(isGame)
    .sort((a, b) => (b.lastPlayed ?? 0) - (a.lastPlayed ?? 0))
    .slice(0, 3);
  return [...fixed, ...games];
}

/** Icons packed in a loose hex cluster around (cx, cy). */
function hexPack(ids: string[], size: number, cx: number, cy: number): PlacedIcon[] {
  const spacing = size * 1.15;
  return honeycombSlots(ids.length).map(({ q, r }, i) => ({
    appId: ids[i],
    x: cx + spacing * (q + r / 2),
    y: cy + spacing * (Math.sqrt(3) / 2) * r,
    size,
  }));
}

function boxOf(icons: PlacedIcon[], pad: number): Rect {
  const x0 = Math.min(...icons.map((i) => i.x - i.size / 2)) - pad;
  const y0 = Math.min(...icons.map((i) => i.y - i.size / 2)) - pad;
  const x1 = Math.max(...icons.map((i) => i.x + i.size / 2)) + pad;
  const y1 = Math.max(...icons.map((i) => i.y + i.size / 2)) + pad;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

function overlapArea(a: Rect, b: Rect): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

/**
 * Spec §9.3: shuffle the non-centre apps, split them into groups of 2–6, give each group a scale of
 * 0.75–1.35×, and place groups by rejection sampling so they overlap neither the centre, each other,
 * nor `avoid` (e.g. the drawer handle), preferring spots nearer the centre.
 */
export function buildClusters(apps: AppItem[], rng: () => number, bounds: { w: number; h: number }, avoid: Rect[] = []): ClusterLayout {
  const centerApps = centerSet(apps);
  const centerIds = new Set(centerApps.map((a) => a.id));
  const rest = apps.filter((a) => !centerIds.has(a.id)).map((a) => a.id);

  // 1. Fisher–Yates shuffle.
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }

  // 2. Groups of 2–6, never leaving a single app behind.
  const sizes: number[] = [];
  let remaining = rest.length;
  while (remaining > 0) {
    let size = Math.min(2 + Math.floor(rng() * 5), remaining);
    if (remaining - size === 1) size += size < 6 ? 1 : -1;
    sizes.push(size);
    remaining -= size;
  }

  // 4. Centre cluster.
  const cx = bounds.w / 2;
  const cy = bounds.h / 2;
  const center = hexPack(centerApps.map((a) => a.id), BASE * CENTER_SCALE, cx, cy);
  const blocked: Rect[] = [boxOf(center, PAD), ...avoid];

  // 3 + 5. Scale, pack and place each group.
  const groups: ClusterLayout['groups'] = [];
  let k = 0;
  for (const size of sizes) {
    const ids = rest.slice(k, k + size);
    k += size;
    const scale = 0.75 + rng() * 0.6;
    const local = hexPack(ids, BASE * scale, 0, 0);
    const lb = boxOf(local, 0);

    let best: { icons: PlacedIcon[]; overlap: number; dist: number } | null = null;
    let valid = 0;
    for (let t = 0; t < TRIES && valid < CANDIDATES; t++) {
      const gx = MARGIN - lb.x + rng() * Math.max(0, bounds.w - 2 * MARGIN - lb.w);
      const gy = MARGIN - lb.y + rng() * Math.max(0, bounds.h - 2 * MARGIN - lb.h);
      const icons = local.map((i) => ({ ...i, x: i.x + gx, y: i.y + gy }));
      const box = boxOf(icons, PAD);
      const overlap = blocked.reduce((sum, b) => sum + overlapArea(box, b), 0);
      const dist = Math.hypot(gx - cx, gy - cy);
      if (overlap === 0) valid++;
      if (!best || overlap < best.overlap || (overlap === best.overlap && dist < best.dist)) best = { icons, overlap, dist };
    }
    groups.push({ scale, icons: best!.icons });
    blocked.push(boxOf(best!.icons, PAD));
  }

  return { center, groups };
}
