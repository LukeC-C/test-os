import { act, fireEvent, render, screen } from '@testing-library/react';
import App from '../App';
import { useShellStore } from '../shell/store';
import { useToastStore } from '../ui/toastStore';

beforeEach(() => {
  useShellStore.setState({ prereqPassed: ['personal'] });
  useShellStore.getState().openWorkspace('personal');
});
afterEach(() => vi.useRealTimers());

const positions = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-app-id]'))
    .map((b) => `${b.dataset.appId}@${b.style.left},${b.style.top}`)
    .sort()
    .join('|');

it('shows the personal apps with the fixed centre cluster', () => {
  render(<App />);
  for (const name of ['Discord', 'Gmail', 'Chrome']) {
    expect(screen.getByRole('button', { name })).toHaveAttribute('data-center', 'true');
  }
});

it('moving an app to another workspace removes it from Personal', () => {
  render(<App />);
  fireEvent.contextMenu(screen.getByRole('button', { name: 'Spotify' }));
  fireEvent.change(screen.getByRole('combobox', { name: 'Move Spotify to' }), { target: { value: 'design' } });
  expect(screen.queryByRole('button', { name: 'Spotify' })).toBeNull();
});

it('launching a Game Pass game says it runs in the Windows VM', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Starfall Tactics' }));
  expect(useToastStore.getState().toasts.at(-1)?.text).toBe('Launching Starfall Tactics in the Windows VM');
});

it('reshuffles each time the Home tab opens', () => {
  vi.useFakeTimers();
  vi.setSystemTime(1000);
  render(<App />);
  const before = positions();
  let id = '';
  act(() => {
    id = useShellStore.getState().openTab('personal', { kind: 'browser', title: 'x' });
  });
  expect(document.querySelector('[data-app-id]')).toBeNull();
  act(() => {
    vi.setSystemTime(2000);
    useShellStore.getState().closeTab('personal', id);
  });
  expect(positions()).not.toBe(before);
});

it('drawer opens to TBD', () => {
  render(<App />);
  expect(screen.queryByText('TBD')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Open drawer' }));
  expect(screen.getByText('TBD')).toBeInTheDocument();
});
