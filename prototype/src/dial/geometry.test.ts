import { orbitPositions, pickTarget } from './geometry';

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
