import { mockApps } from '../mock/apps';
import { buildClusters, centerSet, type PlacedIcon } from './clusters';
import { mulberry32 } from './rng';

const apps = mockApps;
const bounds = { w: 1600, h: 900 };

const bbox = (icons: PlacedIcon[]) => {
  const xs0 = icons.map((i) => i.x - i.size / 2), xs1 = icons.map((i) => i.x + i.size / 2);
  const ys0 = icons.map((i) => i.y - i.size / 2), ys1 = icons.map((i) => i.y + i.size / 2);
  return { x0: Math.min(...xs0), x1: Math.max(...xs1), y0: Math.min(...ys0), y1: Math.max(...ys1) };
};
const overlaps = (a: ReturnType<typeof bbox>, b: ReturnType<typeof bbox>) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

it('is deterministic per seed and varies across seeds', () => {
  expect(buildClusters(apps, mulberry32(1), bounds)).toEqual(buildClusters(apps, mulberry32(1), bounds));
  expect(buildClusters(apps, mulberry32(1), bounds)).not.toEqual(buildClusters(apps, mulberry32(2), bounds));
});

it('places every non-centre app exactly once, in groups of 2–6', () => {
  for (const seed of [3, 7, 11, 19]) {
    const L = buildClusters(apps, mulberry32(seed), bounds);
    const ids = L.groups.flatMap((g) => g.icons.map((i) => i.appId));
    const centre = centerSet(apps).map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length + centre.length).toBe(apps.length);
    expect(L.groups.every((g) => g.icons.length >= 2 && g.icons.length <= 6)).toBe(true);
  }
});

it('centre holds discord, gmail, chrome and the 3 most recent games', () => {
  const threeMostRecentGameIds = apps
    .filter((a) => a.source !== 'app')
    .sort((a, b) => b.lastPlayed! - a.lastPlayed!)
    .slice(0, 3)
    .map((a) => a.id);
  expect(centerSet(apps).map((a) => a.id)).toEqual(['discord', 'gmail', 'chrome', ...threeMostRecentGameIds]);
  expect(buildClusters(apps, mulberry32(1), bounds).center.map((i) => i.appId)).toEqual(centerSet(apps).map((a) => a.id));
});

it('scales stay in range and nothing overlaps (groups, centre, drawer handle)', () => {
  const handle = { x: 1552, y: 780, w: 48, h: 96 };
  for (const seed of [4, 5, 6, 8]) {
    const L = buildClusters(apps, mulberry32(seed), bounds, [handle]);
    expect(L.groups.every((g) => g.scale >= 0.75 && g.scale <= 1.35)).toBe(true);
    const boxes = [bbox(L.center), ...L.groups.map((g) => bbox(g.icons))];
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) expect(overlaps(boxes[i], boxes[j])).toBe(false);
    const h = { x0: handle.x, x1: handle.x + handle.w, y0: handle.y, y1: handle.y + handle.h };
    expect(L.groups.some((g) => overlaps(bbox(g.icons), h))).toBe(false);
  }
});
