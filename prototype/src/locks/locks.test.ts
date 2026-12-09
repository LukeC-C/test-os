import { activeLocks, canStartLock, formatRemaining, isAccessible, remainingMs, startLock } from './locks';

const T = 1_000_000;

it('lock-in blocks other workspaces but never admin', () => {
  const l = startLock([], 'school', 'in', 25, T);
  expect(isAccessible('school', l, T)).toBe(true);
  expect(isAccessible('work', l, T)).toBe(false);
  expect(isAccessible('admin', l, T)).toBe(true);
});

it('lock-out blocks only that workspace', () => {
  const l = startLock([], 'personal', 'out', 25, T);
  expect(isAccessible('personal', l, T)).toBe(false);
  expect(isAccessible('shopping', l, T)).toBe(true);
});

it('expired locks stop applying', () => {
  const l = startLock([], 'personal', 'out', 25, T);
  expect(isAccessible('personal', l, T + 25 * 60_000)).toBe(true);
  expect(activeLocks(l, T + 25 * 60_000)).toEqual([]);
});

it('cannot start a lock on a workspace without a lock type, already locked, or blocked', () => {
  expect(canStartLock('calendar', null, [], T)).toBe(false);
  const l = startLock([], 'school', 'in', 25, T);
  expect(canStartLock('school', 'in', l, T)).toBe(false);
  expect(canStartLock('personal', 'out', l, T)).toBe(false);
  expect(canStartLock('personal', 'out', [], T)).toBe(true);
});

it('rejects bad durations', () => {
  expect(() => startLock([], 'school', 'in', 0, T)).toThrow();
  expect(() => startLock([], 'school', 'in', 601, T)).toThrow();
  expect(() => startLock([], 'school', 'in', 2.5, T)).toThrow();
});

it('formats remaining time', () => {
  expect(formatRemaining(24 * 60_000 + 59_000)).toBe('24:59');
  expect(formatRemaining(65 * 60_000)).toBe('1:05:00');
  expect(remainingMs(startLock([], 'school', 'in', 1, T)[0], T + 120_000)).toBe(0);
});
