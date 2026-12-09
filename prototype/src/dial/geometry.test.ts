import { orbitPositions, pickSticky, pickTarget } from './geometry';

it('places orb 0 on top, clockwise', () => {
  const p = orbitPositions(4, 100);
  expect(p[0].x).toBeCloseTo(0);
  expect(p[0].y).toBeCloseTo(-100);
  expect(p[1].x).toBeCloseTo(100);
  expect(p[1].y).toBeCloseTo(0);
});

it('picks by direction with a center dead zone', () => {
  expect(pickTarget(0, -50, 4, 24)).toBe(0);
  expect(pickTarget(50, 0, 4, 24)).toBe(1);
  expect(pickTarget(5, 5, 4, 24)).toBe('center');
  expect(pickTarget(-50, -1, 4, 24)).toBe(3);
});

it('splits 7 sectors evenly around the top', () => {
  expect(pickTarget(80, -40, 7, 24)).toBe(1); // 63°, sector 1 spans 26°–77°
  expect(pickTarget(-10, -100, 7, 24)).toBe(0); // just left of top wraps to 0
});

const at = (deg: number, r: number) => [r * Math.sin((deg * Math.PI) / 180), -r * Math.cos((deg * Math.PI) / 180)] as const;

it('sticky: stays on the current orb until the pointer is a margin past the sector edge', () => {
  // 4 sectors; orb 0 spans -45°..45°. 24 px margin, measured square to the edge.
  expect(pickSticky(...at(50, 200), 4, 40, 0, 24)).toBe(0); // 5° past: 17 px, not enough
  expect(pickSticky(...at(60, 200), 4, 40, 0, 24)).toBe(1); // 15° past: 52 px
  expect(pickSticky(...at(65, 50), 4, 40, 0, 24)).toBe(0); // near the centre 20° past is only 17 px
  expect(pickSticky(...at(80, 50), 4, 40, 0, 24)).toBe(1); // 35° past: 29 px
});

it('sticky: big moves and fresh picks are immediate; the centre still cancels', () => {
  expect(pickSticky(...at(180, 50), 4, 40, 0, 24)).toBe(2); // straight across
  expect(pickSticky(...at(50, 200), 4, 40, 'center', 24)).toBe(1); // nothing hovered yet
  expect(pickSticky(...at(50, 30), 4, 40, 0, 24)).toBe('center');
});
