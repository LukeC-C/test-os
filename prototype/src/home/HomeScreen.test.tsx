import { render, screen } from '@testing-library/react';
import App from '../App';
import { useShellStore } from '../shell/store';

afterEach(() => vi.useRealTimers());

it('shows the clock and one indicator mark per open workspace', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 9, 14, 5));
  useShellStore.getState().openWorkspace('school');
  useShellStore.getState().openWorkspace('work');
  useShellStore.getState().goHome();
  render(<App />);
  expect(screen.getByText(/\d{1,2}:05/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Work' })).toHaveAttribute('data-active', 'true');
  expect(screen.getByRole('button', { name: 'School' })).toHaveAttribute('data-active', 'false');
});

it('clicking an indicator mark switches to that workspace', () => {
  useShellStore.getState().openWorkspace('school');
  useShellStore.getState().goHome();
  render(<App />);
  screen.getByRole('button', { name: 'School' }).click();
  expect(useShellStore.getState().view).toEqual({ kind: 'workspace', id: 'school' });
});
