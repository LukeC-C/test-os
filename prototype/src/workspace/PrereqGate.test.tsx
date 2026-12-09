import { act, fireEvent, render, screen } from '@testing-library/react';
import App from '../App';
import { useAuthStore } from '../auth/authStore';
import { useShellStore } from '../shell/store';

afterEach(() => vi.useRealTimers());

it('passes after the check when everything is signed in', () => {
  vi.useFakeTimers();
  useShellStore.getState().openWorkspace('school');
  render(<App />);
  expect(screen.getByRole('status')).toHaveTextContent('Checking sign-ins');
  act(() => { vi.advanceTimersByTime(600); });
  expect(screen.queryByRole('status')).toBeNull();
  expect(useShellStore.getState().prereqPassed).toContain('school');
});

it('blocks on a signed-out service until signed in', () => {
  vi.useFakeTimers();
  useAuthStore.getState().signOut('lms');
  useShellStore.getState().openWorkspace('school');
  render(<App />);
  act(() => { vi.advanceTimersByTime(600); });
  expect(screen.getByRole('dialog', { name: 'Sign in to University LMS' })).toBeInTheDocument();
  expect(useShellStore.getState().prereqPassed).not.toContain('school');
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(useAuthStore.getState().isSignedIn('lms')).toBe(true);
  expect(useShellStore.getState().prereqPassed).toContain('school');
});

it('walks through several missing sign-ins in order', () => {
  vi.useFakeTimers();
  useAuthStore.getState().signOut('github');
  useAuthStore.getState().signOut('uni-email');
  useShellStore.getState().openWorkspace('school');
  render(<App />);
  act(() => { vi.advanceTimersByTime(600); });
  expect(screen.getByRole('dialog', { name: 'Sign in to GitHub' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(screen.getByRole('dialog', { name: 'Sign in to University email' })).toBeInTheDocument();
});

it('does not re-check a workspace that already passed', () => {
  useShellStore.setState({ prereqPassed: ['school'] });
  useShellStore.getState().openWorkspace('school');
  render(<App />);
  expect(screen.queryByRole('status')).toBeNull();
});

it('keeps the dashboard rendered underneath the blur', () => {
  vi.useFakeTimers();
  useAuthStore.getState().signOut('lms');
  useShellStore.getState().openWorkspace('school');
  render(<App />);
  expect(document.querySelector('[data-pane-kind="todo"]')).toBeInTheDocument();
});

it('a Workspace that passed before is blocked again once one of its services is signed out', () => {
  useShellStore.setState({ prereqPassed: ['school'] });
  useShellStore.getState().openWorkspace('school');
  render(<App />);
  expect(screen.queryByRole('dialog')).toBeNull();
  act(() => useAuthStore.getState().signOut('lms'));
  expect(screen.getByRole('dialog', { name: 'Sign in to University LMS' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(screen.queryByRole('dialog')).toBeNull();
});
