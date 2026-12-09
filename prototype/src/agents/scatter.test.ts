import { agentSpots } from './scatter';

it('scatters agents inside the pane, spaced out and not on one line', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  const spots = agentSpots(ids, 'school');
  expect(spots).toHaveLength(7);
  for (const p of spots) {
    expect(p.x).toBeGreaterThanOrEqual(8);
    expect(p.x).toBeLessThanOrEqual(92);
    expect(p.y).toBeGreaterThanOrEqual(35);
    expect(p.y).toBeLessThanOrEqual(75);
    expect(p.floatDelay).toBeLessThanOrEqual(0);
  }
  const xs = spots.map((p) => p.x);
  for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThan(100 / 7 / 2);
  expect(new Set(spots.map((p) => Math.round(p.y))).size).toBeGreaterThan(1);
});

it('is stable per workspace and differs between workspaces', () => {
  expect(agentSpots(['a', 'b'], 'design')).toEqual(agentSpots(['a', 'b'], 'design'));
  expect(agentSpots(['a', 'b'], 'design')).not.toEqual(agentSpots(['a', 'b'], 'work'));
});

it('centres a single agent horizontally', () => {
  expect(agentSpots(['solo'], 'calendar')[0].x).toBeGreaterThan(35);
  expect(agentSpots(['solo'], 'calendar')[0].x).toBeLessThan(65);
});
