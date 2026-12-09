import { mulberry32 } from '../personal/rng';
import { fieldBounds, fling, PUCK, scatterPucks, stepPucks, type Puck } from './pucks';

const b = { minX: 50, minY: 40, maxX: 750, maxY: 240 };
const still = () => 0.25; // fixed rand for drift nudges
const run = (ps: Puck[], secs: number, held: string | null = null, o = PUCK) => {
  for (let t = 0; t < secs; t += 1 / 60) stepPucks(ps, 1 / 60, b, o, held, still);
};
const speed = (p: Puck) => Math.hypot(p.vx, p.vy);

it('fieldBounds keeps the icon, its name and a margin inside the box; no box, no field', () => {
  expect(fieldBounds(400, 300)).toEqual({ minX: 48, minY: 36, maxX: 352, maxY: 244 });
  expect(fieldBounds(0, 0)).toBeNull();
  const tiny = fieldBounds(60, 60)!;
  expect(tiny.minX).toBe(tiny.maxX);
  expect(tiny.minY).toBe(tiny.maxY);
});

it('scatters pucks at random spots inside the bounds without overlaps', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  const ps = scatterPucks(ids, b, PUCK, mulberry32(1));
  expect(ps.map((p) => p.id)).toEqual(ids);
  for (const p of ps) {
    expect(p.x).toBeGreaterThanOrEqual(b.minX);
    expect(p.x).toBeLessThanOrEqual(b.maxX);
    expect(p.y).toBeGreaterThanOrEqual(b.minY);
    expect(p.y).toBeLessThanOrEqual(b.maxY);
  }
  for (let i = 0; i < ps.length; i++)
    for (let j = i + 1; j < ps.length; j++)
      expect(Math.hypot(ps[i].x - ps[j].x, ps[i].y - ps[j].y)).toBeGreaterThanOrEqual(2 * PUCK.radius);
  expect(new Set(ps.map((p) => Math.round(p.y))).size).toBeGreaterThan(1);
  expect(scatterPucks(ids, b, PUCK, mulberry32(2))).not.toEqual(ps);
});

it('bounces off the walls and stays inside', () => {
  const p: Puck = { id: 'a', x: b.maxX - 1, y: 100, vx: 300, vy: 0 };
  stepPucks([p], 1 / 60, b, PUCK, null, still);
  expect(p.x).toBeLessThanOrEqual(b.maxX);
  expect(p.vx).toBeLessThan(-200);
});

it('pucks collide like equal masses: momentum passes from one to the other', () => {
  const a: Puck = { id: 'a', x: 200, y: 100, vx: 400, vy: 0 };
  const c: Puck = { id: 'c', x: 200 + 2 * PUCK.radius, y: 100, vx: 0, vy: 0 };
  stepPucks([a, c], 1 / 60, b, PUCK, null, still);
  expect(c.vx).toBeGreaterThan(300);
  expect(a.vx).toBeLessThan(100);
  expect(a.vx + c.vx).toBeGreaterThan(380); // momentum kept, bar a little friction
  expect(a.vx + c.vx).toBeLessThanOrEqual(400);
});

it('overlapping pucks are pushed apart', () => {
  const ps: Puck[] = [
    { id: 'a', x: 300, y: 120, vx: 0, vy: 0 },
    { id: 'c', x: 310, y: 120, vx: 0, vy: 0 },
  ];
  stepPucks(ps, 1 / 60, b, PUCK, null, still);
  expect(Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y)).toBeGreaterThanOrEqual(2 * PUCK.radius - 0.01);
});

it('air friction slows a flung puck down to a slow drift, never to a dead stop', () => {
  const fast: Puck = { id: 'a', x: 400, y: 140, vx: 1000, vy: 0 };
  run([fast], 4);
  expect(speed(fast)).toBeLessThan(60);
  expect(speed(fast)).toBeGreaterThanOrEqual(PUCK.drift * 0.99);
  const stopped: Puck = { id: 'c', x: 400, y: 140, vx: 0, vy: 0 };
  run([stopped], 3);
  expect(speed(stopped)).toBeGreaterThan(PUCK.drift * 0.7);
  expect(speed(stopped)).toBeLessThanOrEqual(PUCK.drift * 1.01);
});

it('with no drift (reduced motion) a puck comes to rest', () => {
  const p: Puck = { id: 'a', x: 400, y: 140, vx: 300, vy: 0 };
  run([p], 8, null, { ...PUCK, drift: 0 });
  expect(speed(p)).toBeLessThan(1);
});

it('a held puck stays where the pointer put it and knocks others away', () => {
  const held: Puck = { id: 'h', x: 300, y: 120, vx: 0, vy: 0 };
  const other: Puck = { id: 'o', x: 300 + 2 * PUCK.radius - 4, y: 120, vx: -300, vy: 0 };
  stepPucks([held, other], 1 / 60, b, PUCK, 'h', still);
  expect(held).toMatchObject({ x: 300, y: 120 });
  expect(other.vx).toBeGreaterThan(200);
  expect(other.x - held.x).toBeGreaterThanOrEqual(2 * PUCK.radius - 0.01);
});

it('fling caps the speed of a release', () => {
  const p: Puck = { id: 'a', x: 0, y: 0, vx: 0, vy: 0 };
  fling(p, 3000, 4000, PUCK.maxSpeed);
  expect(speed(p)).toBeCloseTo(PUCK.maxSpeed);
  expect(p.vy / p.vx).toBeCloseTo(4 / 3);
  fling(p, 30, 40, PUCK.maxSpeed);
  expect(p).toMatchObject({ vx: 30, vy: 40 });
});
