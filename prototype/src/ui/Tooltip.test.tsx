import { act, fireEvent, render, screen } from '@testing-library/react';
import Tooltip from './Tooltip';

afterEach(() => vi.useRealTimers());

it('shows after 1000ms of hover', () => {
  vi.useFakeTimers();
  render(<Tooltip text="Ctrl+Alt+L"><button>Lock</button></Tooltip>);
  fireEvent.mouseEnter(screen.getByText('Lock'));
  act(() => { vi.advanceTimersByTime(999); });
  expect(screen.queryByRole('tooltip')).toBeNull();
  act(() => { vi.advanceTimersByTime(1); });
  expect(screen.getByRole('tooltip')).toHaveTextContent('Ctrl+Alt+L');
});

it('hides on leave and never shows for a short hover', () => {
  vi.useFakeTimers();
  render(<Tooltip text="Ctrl+Alt+L"><button>Lock</button></Tooltip>);
  fireEvent.mouseEnter(screen.getByText('Lock'));
  act(() => { vi.advanceTimersByTime(500); });
  fireEvent.mouseLeave(screen.getByText('Lock'));
  act(() => { vi.advanceTimersByTime(1000); });
  expect(screen.queryByRole('tooltip')).toBeNull();
});
