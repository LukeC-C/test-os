import { act, fireEvent, render } from '@testing-library/react';
import App from '../App';
import { lastPointer } from '../input/pointer';
import { useLockStore } from '../locks/lockStore';
import { useShellStore } from '../shell/store';

const holdAlt = () => {
  fireEvent.keyDown(window, { key: 'Alt' });
  act(() => { vi.advanceTimersByTime(250); });
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('hold, flick toward orb 1, release → opens work', () => {
  render(<App />);
  holdAlt();
  fireEvent.mouseMove(window, { clientX: lastPointer.x + 80, clientY: lastPointer.y - 40 }); // 63° from top: orb 1's sector is 26°–77°
  expect(document.querySelector('[data-ws="work"]')).toHaveAttribute('data-size', 'large');
  fireEvent.keyUp(window, { key: 'Alt' });
  expect(useShellStore.getState().view).toEqual({ kind: 'workspace', id: 'work' });
});

it('release on center stays home', () => {
  render(<App />);
  holdAlt();
  expect(document.querySelector('[data-ws="center"]')).toBeInTheDocument();
  fireEvent.keyUp(window, { key: 'Alt' });
  expect(useShellStore.getState().view.kind).toBe('home');
  expect(document.querySelector('[data-ws="center"]')).toBeNull();
});

it('glows open workspaces and disables locked ones', () => {
  useShellStore.getState().openWorkspace('school');
  useShellStore.getState().goHome();
  useLockStore.getState().start('personal', 'out', 25);
  render(<App />);
  holdAlt();
  expect(document.querySelector('[data-ws="school"]')).toHaveAttribute('data-open', 'true');
  expect(document.querySelector('[data-ws="personal"]')).toHaveAttribute('data-disabled', 'true');
});

it('a locked orb cannot be chosen', () => {
  useLockStore.getState().start('personal', 'out', 25);
  render(<App />);
  holdAlt();
  // personal is orb 2 (~103° clockwise from top)
  fireEvent.mouseMove(window, { clientX: lastPointer.x + 100, clientY: lastPointer.y + 25 });
  expect(useShellStore.getState().dialHover).toBe('center');
  fireEvent.keyUp(window, { key: 'Alt' });
  expect(useShellStore.getState().view.kind).toBe('home');
});

it('no dial in a workspace', () => {
  useShellStore.getState().openWorkspace('school');
  render(<App />);
  holdAlt();
  expect(document.querySelector('[data-ws="center"]')).toBeNull();
});
