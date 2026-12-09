import { useShellStore } from './store';
import { useLockStore } from '../locks/lockStore';

it('opens, remembers, and goes home', () => {
  const s = useShellStore.getState();
  expect(s.openWorkspace('school')).toBe(true);
  expect(useShellStore.getState().view).toEqual({ kind: 'workspace', id: 'school' });
  expect(useShellStore.getState().lastUsed).toBe('school');
  s.goHome();
  expect(useShellStore.getState().view.kind).toBe('home');
});

it('keeps one instance per workspace', () => {
  useShellStore.getState().openWorkspace('school');
  useShellStore.getState().openWorkspace('school');
  expect(useShellStore.getState().open).toEqual(['school']);
});

it('refuses an inaccessible workspace', () => {
  useLockStore.getState().start('personal', 'out', 25);
  expect(useShellStore.getState().openWorkspace('personal')).toBe(false);
  expect(useShellStore.getState().open).toEqual([]);
});

it('clamps volume', () => {
  useShellStore.getState().setVolume(130);
  expect(useShellStore.getState().volume).toBe(100);
  useShellStore.getState().setVolume(-5);
  expect(useShellStore.getState().volume).toBe(0);
});

it('tabs open active and close back to home', () => {
  const id = useShellStore.getState().openTab('shopping', { kind: 'browser', title: 'New tab' });
  expect(useShellStore.getState().activeTab.shopping).toBe(id);
  useShellStore.getState().closeTab('shopping', id);
  expect(useShellStore.getState().activeTab.shopping).toBe('home');
  expect(useShellStore.getState().tabs.shopping).toEqual([]);
});

it('closing the current workspace goes home and forgets its prereq pass', () => {
  useShellStore.getState().openWorkspace('personal');
  useShellStore.getState().markPrereqPassed('personal');
  useShellStore.getState().closeWorkspace('personal');
  const s = useShellStore.getState();
  expect(s.view.kind).toBe('home');
  expect(s.open).not.toContain('personal');
  expect(s.prereqPassed).not.toContain('personal');
});
