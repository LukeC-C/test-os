import { applyLocalOverrides, deepMerge } from './merge';
import { parseConfig } from './schema';
import { defaultRaw } from './defaults';

it('overrides names locally and keeps everything else', () => {
  const out = applyLocalOverrides(defaultRaw(), {
    workspaces: { school: { name: 'Uni' } },
    system: { serviceLabels: { lms: 'MyLMS' } },
  });
  const r = parseConfig(out);
  expect(r.ok && r.config.workspaces.school.name).toBe('Uni');
  expect(r.ok && r.config.system.serviceLabels.lms).toBe('MyLMS');
  expect(r.ok && r.config.system.serviceLabels.github).toBe('GitHub');
});

it('replaces arrays instead of merging them', () => {
  expect(deepMerge({ a: [1, 2] }, { a: [3] })).toEqual({ a: [3] });
});

it('does not mutate the base', () => {
  const base = { a: { b: 1 } };
  deepMerge(base, { a: { b: 2 } });
  expect(base.a.b).toBe(1);
});

it('merges arrays of objects by id, so one agent can be renamed alone', () => {
  const out = applyLocalOverrides(defaultRaw(), {
    workspaces: { school: { agents: [{ id: 'calculus', name: 'MATH 201' }] } },
  });
  const r = parseConfig(out);
  if (!r.ok) throw new Error(r.error);
  const agents = r.config.workspaces.school.agents;
  expect(agents.map((a) => a.id)).toEqual(['calculus', 'physics', 'programming', 'writing', 'statistics', 'records', 'email']);
  expect(agents[0].name).toBe('MATH 201');
  expect(agents[0].mock.bubbles.length).toBeGreaterThan(0);
});

it('appends objects whose id is new; plain arrays still replace', () => {
  expect(deepMerge({ a: [{ id: 'x', v: 1 }] }, { a: [{ id: 'y', v: 2 }] })).toEqual({ a: [{ id: 'x', v: 1 }, { id: 'y', v: 2 }] });
  expect(deepMerge({ a: [{ id: 'x' }] }, { a: [1] })).toEqual({ a: [1] });
});
