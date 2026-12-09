export interface Point {
  x: number;
  y: number;
}

/** Screen-space offsets for n orbs; index 0 at the top, then clockwise. */
export function orbitPositions(n: number, radius: number): Point[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n;
    return { x: radius * Math.sin(a), y: -radius * Math.cos(a) };
  });
}

/** Which orb the pointer direction points at; inside the dead zone it is the center. */
export function pickTarget(dx: number, dy: number, n: number, deadzone: number): number | 'center' {
  if (Math.hypot(dx, dy) < deadzone) return 'center';
  const full = 2 * Math.PI;
  const angle = (Math.atan2(dx, -dy) + full) % full;
  return Math.round(angle / (full / n)) % n;
}

/**
 * pickTarget with stickiness: the hovered orb only changes once the pointer is `margin` px past the
 * current sector's edge (measured square to the edge). Near the centre a small move swings the angle a
 * lot, so without this the highlight races ahead of the pointer. Fresh picks and the centre are immediate.
 */
export function pickSticky(
  dx: number,
  dy: number,
  n: number,
  deadzone: number,
  current: number | 'center',
  margin: number,
): number | 'center' {
  const raw = pickTarget(dx, dy, n, deadzone);
  if (raw === 'center' || current === 'center' || raw === current || current >= n) return raw;
  const step = (2 * Math.PI) / n;
  let off = Math.atan2(dx, -dy) - current * step;
  off = Math.atan2(Math.sin(off), Math.cos(off)); // wrap to (-π, π]
  const past = Math.abs(off) - step / 2;
  const beyond = past >= Math.PI / 2 ? Infinity : Math.hypot(dx, dy) * Math.sin(past);
  return beyond >= margin ? raw : current;
}
