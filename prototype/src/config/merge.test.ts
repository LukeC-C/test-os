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
