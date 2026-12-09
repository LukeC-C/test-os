import { act, fireEvent, render } from '@testing-library/react';
import App from '../App';
import { lastPointer } from '../input/pointer';
import { useLockStore } from '../locks/lockStore';
import { useShellStore } from '../shell/store';

const holdAlt = () => {
  fireEvent.keyDown(window, { key: 'Alt' });
  act(() => { vi.advanceTimersByTime(250); });
};

beforeEach(() => {
  vi.useFakeTimers();
  // The dial reads the last pointer position on open; start each test with it at the screen centre.
  lastPointer.x = window.innerWidth / 2;
  lastPointer.y = window.innerHeight / 2;
});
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

it('rays run from the screen centre, and hover is set as soon as the dial opens', () => {
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;
  lastPointer.x = cx - 300; // up-left of centre: orb 6's sector (admin)
  lastPointer.y = cy - 200;
  render(<App />);
  holdAlt();
  expect(document.querySelector('[data-ws="admin"]')).toHaveAttribute('data-size', 'large');
  fireEvent.mouseMove(window, { clientX: cx, clientY: cy - 300 }); // straight up from centre
  expect(document.querySelector('[data-ws="school"]')).toHaveAttribute('data-size', 'large');
  fireEvent.mouseMove(window, { clientX: cx + 10, clientY: cy - 10 }); // inside the centre dead zone
  expect(useShellStore.getState().dialHover).toBe('center');
  expect(document.querySelector('.dial__label')).toHaveTextContent('Release to cancel');
  fireEvent.mouseMove(window, { clientX: cx - 600, clientY: cy - 400 }); // far out, same ray as admin
  fireEvent.keyUp(window, { key: 'Alt' });
  expect(useShellStore.getState().view).toEqual({ kind: 'workspace', id: 'admin' });
});

it('the highlight does not race ahead: it moves on only once the pointer is clearly in the next sector', () => {
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;
  const to = (deg: number, r: number) =>
    fireEvent.mouseMove(window, { clientX: cx + r * Math.sin((deg * Math.PI) / 180), clientY: cy - r * Math.cos((deg * Math.PI) / 180) });
  render(<App />);
  holdAlt();
  to(0, 200);
  expect(document.querySelector('[data-ws="school"]')).toHaveAttribute('data-size', 'large');
  to(28, 200); // 2° over the school/work edge (25.7°): still school
  expect(document.querySelector('[data-ws="school"]')).toHaveAttribute('data-size', 'large');
  to(45, 200); // well inside work's sector
  expect(document.querySelector('[data-ws="work"]')).toHaveAttribute('data-size', 'large');
});
