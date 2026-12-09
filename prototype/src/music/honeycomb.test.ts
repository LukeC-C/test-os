import { hexDistance, honeycombSlots, rankByUse } from './honeycomb';

it('fills the honeycomb center-out', () => {
  const s = honeycombSlots(7);
  expect(s[0]).toEqual({ q: 0, r: 0 });
  expect(s.slice(1).every((x) => hexDistance(x, { q: 0, r: 0 }) === 1)).toBe(true);
  expect(new Set(s.map((x) => `${x.q},${x.r}`)).size).toBe(7);
  expect(hexDistance(honeycombSlots(8)[7], { q: 0, r: 0 })).toBe(2);
  expect(new Set(honeycombSlots(19).map((x) => `${x.q},${x.r}`)).size).toBe(19);
});

it('ranks by play count then name', () => {
  expect(rankByUse([{ id: 'a', name: 'B' }, { id: 'b', name: 'A' }, { id: 'c', name: 'C' }], { c: 3 }).map((x) => x.id)).toEqual(['c', 'b', 'a']);
});
