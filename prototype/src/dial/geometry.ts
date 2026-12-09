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
