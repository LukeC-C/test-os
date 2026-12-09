import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { useShellStore } from '../shell/store';

it('renders the school dashboard panes', () => {
  useShellStore.getState().openWorkspace('school');
  render(<App />);
  for (const k of ['agents', 'chat', 'browser', 'todo', 'notes']) {
    expect(document.querySelector(`[data-pane-kind="${k}"]`)).toBeInTheDocument();
  }
});

it('renders every sketched workspace', () => {
  const expected: Record<string, string[]> = {
    work: ['agents', 'chat', 'workTabs', 'email'],
    personal: ['appField'],
    design: ['agents', 'chat', 'ideas', 'browser'],
    shopping: ['agents', 'chat', 'products', 'wardrobe'],
    calendar: ['agents', 'chat', 'calendar', 'browser'],
    admin: ['adminConsole'],
  };
  for (const [ws, kinds] of Object.entries(expected)) {
    useShellStore.getState().openWorkspace(ws as any);
    const { unmount } = render(<App />);
    for (const k of kinds) expect(document.querySelector(`[data-pane-kind="${k}"]`), `${ws}:${k}`).toBeInTheDocument();
    unmount();
  }
});

it('shopping + opens a tab; closing returns to Home tab', async () => {
  useShellStore.getState().openWorkspace('shopping');
  render(<App />);
  await userEvent.click(screen.getByRole('button', { name: 'New tab' }));
  expect(screen.getAllByRole('tab')).toHaveLength(2);
  expect(screen.getByRole('tab', { name: 'Home' })).toHaveAttribute('aria-selected', 'false');
  await userEvent.click(screen.getByRole('button', { name: /^Close / }));
  expect(document.querySelector('[data-pane-kind="products"]')).toBeInTheDocument();
});

it('no new-tab button where tabs are not allowed', () => {
  useShellStore.getState().openWorkspace('school');
  render(<App />);
  expect(screen.queryByRole('button', { name: 'New tab' })).toBeNull();
});

it('admin star opens a single terminal tab', async () => {
  useShellStore.getState().openWorkspace('admin');
  render(<App />);
  const star = screen.getByRole('button', { name: 'Logs and terminal' });
  await userEvent.click(star);
  await userEvent.click(star);
  expect(useShellStore.getState().tabs.admin).toHaveLength(1);
});

it('the lock button exists only where there is a lock type', () => {
  useShellStore.getState().openWorkspace('calendar');
  const { unmount } = render(<App />);
  expect(screen.queryByRole('button', { name: 'Lock menu' })).toBeNull();
  unmount();
  useShellStore.getState().openWorkspace('school');
  render(<App />);
  expect(screen.getByRole('button', { name: 'Lock menu' })).toBeInTheDocument();
});

it('reset layout drops saved sizes for this workspace only', async () => {
  useShellStore.getState().openWorkspace('school');
  render(<App />);
  localStorage.setItem('wos.layout.school.row:old(chat,todo)', '{"root":{"chat":70,"todo":30}}');
  localStorage.setItem('wos.layout.work.row:root(chat,todo)', '{}');
  await userEvent.click(screen.getByRole('button', { name: 'Reset layout' }));
  expect(Object.keys(localStorage).filter((k) => k.startsWith('wos.layout.school.'))).toEqual([]);
  expect(localStorage.getItem('wos.layout.work.row:root(chat,todo)')).toBe('{}');
});
