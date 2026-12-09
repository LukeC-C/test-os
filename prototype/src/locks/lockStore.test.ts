import { useLockStore } from './lockStore';

const T = 1_000_000;

afterEach(() => vi.useRealTimers());

it('survives a reload and drops locks that expired meanwhile (Review Focus 1)', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(T);
  useLockStore.getState().start('school', 'in', 25);
  useLockStore.getState().start('personal', 'out', 1);
  vi.setSystemTime(T + 2 * 60_000);
  // Simulate a reload: wipe memory, keep what was saved (setState also writes, so restore it).
  const saved = localStorage.getItem('wos.locks')!;
  useLockStore.setState({ locks: [] }, false);
  localStorage.setItem('wos.locks', saved);
  await useLockStore.persist.rehydrate();
  expect(useLockStore.getState().locks.map((l) => l.workspaceId)).toEqual(['school']);
});

it('prune drops expired locks', () => {
  useLockStore.getState().start('personal', 'out', 1, 0);
  useLockStore.getState().prune(61_000);
  expect(useLockStore.getState().locks).toEqual([]);
});
