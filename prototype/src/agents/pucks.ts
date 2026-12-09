// Air-hockey physics for the agent icons: pucks glide on a low-friction table, bounce off its edges and
// each other, and can be grabbed, dragged and flung. Pure functions over plain data; the pane drives them.

export type Puck = { id: string; x: number; y: number; vx: number; vy: number };
export type Bounds = { minX: number; minY: number; maxX: number; maxY: number };
export type PuckOpts = {
  radius: number; // collision radius (px)
  friction: number; // air drag: speed above drift decays by e^(-friction·t)
  drift: number; // slow glide (px/s) the table keeps every puck at; 0 lets them stop
  wallBounce: number; // restitution off an edge
  puckBounce: number; // restitution between pucks
  maxSpeed: number; // fastest fling (px/s)
};

export const PUCK: PuckOpts = { radius: 48, friction: 1.2, drift: 10, wallBounce: 0.85, puckBounce: 0.9, maxSpeed: 1800 };

/** How fast a slowed puck picks its drift back up (1/s). */
const RECOVER = 1;
// Room around a puck's centre (the icon's centre): half an icon plus margin up top, the name below,
// and half the widest name either side.
const SIDE = 48;
const TOP = 36;
const BOTTOM = 56;

/** Where puck centres may sit in a w × h box; null while the box has no size yet. */
export function fieldBounds(w: number, h: number): Bounds | null {
  if (w <= 0 || h <= 0) return null;
  let [minX, maxX, minY, maxY] = [SIDE, w - SIDE, TOP, h - BOTTOM];
  if (maxX < minX) minX = maxX = w / 2;
  if (maxY < minY) minY = maxY = (minY + maxY) / 2;
  return { minX, minY, maxX, maxY };
}

/** Random, non-overlapping spots (best effort when crowded), each puck already drifting. */
export function scatterPucks(ids: string[], b: Bounds, o: PuckOpts, rand: () => number): Puck[] {
  const out: Puck[] = [];
  for (const id of ids) {
    let best = { x: b.minX, y: b.minY, gap: -1 };
    for (let tries = 0; tries < 300 && best.gap < 2 * o.radius; tries++) {
      const x = b.minX + rand() * (b.maxX - b.minX);
      const y = b.minY + rand() * (b.maxY - b.minY);
      const gap = out.reduce((g, p) => Math.min(g, Math.hypot(p.x - x, p.y - y)), Infinity);
      if (gap > best.gap) best = { x, y, gap };
    }
    const a = rand() * 2 * Math.PI;
    out.push({ id, x: best.x, y: best.y, vx: o.drift * Math.cos(a), vy: o.drift * Math.sin(a) });
  }
  return out;
}

/** Release a puck with the pointer's velocity, capped at max. */
export function fling(p: Puck, vx: number, vy: number, max: number): void {
  const s = Math.hypot(vx, vy);
  const k = s > max ? max / s : 1;
  p.vx = vx * k;
  p.vy = vy * k;
}

/** Keep every puck's centre inside the bounds (after a resize, or a shove into a wall). */
export function clampToBounds(ps: Puck[], b: Bounds): void {
  for (const p of ps) {
    p.x = Math.min(Math.max(p.x, b.minX), b.maxX);
    p.y = Math.min(Math.max(p.y, b.minY), b.maxY);
  }
}

function airDrag(p: Puck, h: number, o: PuckOpts, rand: () => number): void {
  const s = Math.hypot(p.vx, p.vy);
  let next: number;
  if (s > o.drift) next = o.drift + (s - o.drift) * Math.exp(-o.friction * h);
  else if (o.drift > 0) next = s + (o.drift - s) * (1 - Math.exp(-RECOVER * h));
  else return;
  if (s < 1e-6) {
    const a = rand() * 2 * Math.PI;
    p.vx = next * Math.cos(a);
    p.vy = next * Math.sin(a);
  } else {
    p.vx *= next / s;
    p.vy *= next / s;
  }
}

function walls(p: Puck, b: Bounds, e: number): void {
  if (p.x < b.minX) [p.x, p.vx] = [b.minX, Math.abs(p.vx) * e];
  else if (p.x > b.maxX) [p.x, p.vx] = [b.maxX, -Math.abs(p.vx) * e];
  if (p.y < b.minY) [p.y, p.vy] = [b.minY, Math.abs(p.vy) * e];
  else if (p.y > b.maxY) [p.y, p.vy] = [b.maxY, -Math.abs(p.vy) * e];
}

/** Separate two touching pucks and exchange momentum along the line between them. A held puck is immovable. */
function collide(a: Puck, c: Puck, aHeld: boolean, cHeld: boolean, o: PuckOpts): void {
  const dx = c.x - a.x;
  const dy = c.y - a.y;
  const d = Math.hypot(dx, dy);
  if (d >= 2 * o.radius) return;
  const [nx, ny] = d > 1e-6 ? [dx / d, dy / d] : [1, 0];
  const overlap = 2 * o.radius - d;
  const share = aHeld ? 0 : cHeld ? 1 : 0.5; // how much of the separation a takes
  a.x -= nx * overlap * share;
  a.y -= ny * overlap * share;
  c.x += nx * overlap * (1 - share);
  c.y += ny * overlap * (1 - share);
  const vn = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
  if (vn >= 0) return; // already separating
  const j = -(1 + o.puckBounce) * vn;
  if (!aHeld && !cHeld) {
    a.vx -= (j / 2) * nx;
    a.vy -= (j / 2) * ny;
    c.vx += (j / 2) * nx;
    c.vy += (j / 2) * ny;
  } else if (aHeld) {
    c.vx += j * nx;
    c.vy += j * ny;
  } else {
    a.vx -= j * nx;
    a.vy -= j * ny;
  }
}

/** Advance the table by dt seconds. The held puck (if any) follows the pointer, so it is not integrated. */
export function stepPucks(ps: Puck[], dt: number, b: Bounds, o: PuckOpts, held: string | null, rand: () => number): void {
  const fastest = ps.reduce((m, p) => Math.max(m, Math.hypot(p.vx, p.vy)), 0);
  const n = Math.min(8, Math.max(1, Math.ceil((fastest * dt) / (o.radius / 2))));
  const h = dt / n;
  for (let k = 0; k < n; k++) {
    for (const p of ps) {
      if (p.id === held) continue;
      airDrag(p, h, o, rand);
      p.x += p.vx * h;
      p.y += p.vy * h;
      walls(p, b, o.wallBounce);
    }
    for (let i = 0; i < ps.length; i++)
      for (let j = i + 1; j < ps.length; j++) collide(ps[i], ps[j], ps[i].id === held, ps[j].id === held, o);
    clampToBounds(
      ps.filter((p) => p.id !== held),
      b,
    );
  }
}
