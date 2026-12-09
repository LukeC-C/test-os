import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from '../App';
import { useLockStore } from './lockStore';
import { useShellStore } from '../shell/store';

const chordL = () => {
  fireEvent.keyDown(window, { key: 'Control' });
  fireEvent.keyDown(window, { key: 'Alt' });
  fireEvent.keyDown(window, { key: 'l', code: 'KeyL' });
};

afterEach(() => vi.useRealTimers());

it('Ctrl+Alt+L opens the menu in School, not in Calendar', () => {
  useShellStore.getState().openWorkspace('calendar');
  render(<App />);
  chordL();
  expect(screen.queryByRole('dialog', { name: /lock/i })).toBeNull();
  cleanup();
  useShellStore.getState().openWorkspace('school');
  render(<App />);
  chordL();
  expect(screen.getByRole('dialog', { name: 'Lock In — School' })).toBeInTheDocument();
});

it('the top-bar lock button opens the same menu', () => {
  useShellStore.getState().openWorkspace('shopping');
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Lock menu' }));
  expect(screen.getByRole('dialog', { name: 'Lock Out — Shopping' })).toBeInTheDocument();
});

it('lock-in blocks other workspaces but not admin, then expires', () => {
  vi.useFakeTimers();
  vi.setSystemTime(0);
  useShellStore.getState().openWorkspace('school');
  render(<App />);
  chordL();
  fireEvent.click(screen.getByRole('button', { name: '25 min' }));
  expect(screen.queryByRole('dialog', { name: /lock/i })).toBeNull();
  expect(useShellStore.getState().openWorkspace('work')).toBe(false);
  expect(useShellStore.getState().openWorkspace('admin')).toBe(true);
  act(() => {
    vi.setSystemTime(25 * 60_000 + 1000);
    vi.advanceTimersByTime(1000);
  });
  expect(useLockStore.getState().locks).toEqual([]);
  expect(useShellStore.getState().openWorkspace('work')).toBe(true);
});

it('lock-out kicks to home and closes the workspace', () => {
  useShellStore.getState().openWorkspace('personal');
  render(<App />);
  chordL();
  fireEvent.click(screen.getByRole('button', { name: '25 min' }));
  expect(useShellStore.getState().view.kind).toBe('home');
  expect(useShellStore.getState().open).not.toContain('personal');
});

it('custom minutes start a lock of that length', () => {
  vi.useFakeTimers();
  vi.setSystemTime(0);
  useShellStore.getState().openWorkspace('design');
  render(<App />);
  chordL();
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Custom minutes' }), { target: { value: '40' } });
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  expect(useLockStore.getState().locks).toEqual([{ workspaceId: 'design', type: 'in', endsAt: 40 * 60_000 }]);
});

it('an active lock shows time left and no way to end it', () => {
  vi.useFakeTimers();
  vi.setSystemTime(0);
  useShellStore.getState().openWorkspace('school');
  useLockStore.getState().start('school', 'in', 25);
  render(<App />);
  chordL();
  expect(screen.getByText('25:00 left')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /end|unlock|stop/i })).toBeNull();
  act(() => { vi.advanceTimersByTime(1000); });
  expect(screen.getByText('24:59 left')).toBeInTheDocument();
});

it('Escape closes the menu', () => {
  useShellStore.getState().openWorkspace('school');
  render(<App />);
  chordL();
  fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });
  expect(screen.queryByRole('dialog', { name: /lock/i })).toBeNull();
});

it('home indicator dims a locked-out workspace', () => {
  useShellStore.getState().openWorkspace('shopping');
  useShellStore.getState().openWorkspace('school');
  useShellStore.getState().goHome();
  useLockStore.getState().start('school', 'in', 25);
  render(<App />);
  expect(screen.getByRole('button', { name: 'Shopping' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'School' })).toBeEnabled();
});
