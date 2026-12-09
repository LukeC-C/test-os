import type { WorkspaceId } from '../config/schema';
import { startLock } from '../locks/locks';
import { visibleNotifications } from './notifications';

const n = (i: number, ws: WorkspaceId = 'school') => ({ id: `${i}`, workspaceId: ws, agentId: 'a', text: `n${i}`, at: i });

it('shows the newest 4 and counts the rest', () => {
  const r = visibleNotifications([6, 1, 2, 3, 4, 5].map((i) => n(i)), [], 10, 4);
  expect(r.shown.map((x) => x.id)).toEqual(['3', '4', '5', '6']);
  expect(r.hidden).toBe(2);
});

it('holds back a locked workspace and releases it after the lock (Review Focus 5)', () => {
  const locks = startLock([], 'shopping', 'out', 25, 0);
  const all = [n(1), n(2, 'shopping')];
  expect(visibleNotifications(all, locks, 1000, 4).shown.map((x) => x.id)).toEqual(['1']);
  expect(visibleNotifications(all, locks, 1000, 4).hidden).toBe(0);
  expect(visibleNotifications(all, locks, 25 * 60_000, 4).shown.map((x) => x.id)).toEqual(['1', '2']);
});
