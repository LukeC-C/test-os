import { act, fireEvent, render, screen } from '@testing-library/react';
import { mockUsage } from '../mock/usage';
import UsageRing from './UsageRing';

afterEach(() => vi.useRealTimers());

it('usage ring hover shows both windows; missing data says so', () => {
  vi.useFakeTimers();
  const usage = mockUsage();
  const { rerender } = render(<UsageRing usage={usage} />);
  const ring = screen.getByLabelText('Usage 42%');
  expect(ring.querySelector('[data-arc]')).toHaveAttribute('data-arc', '42');
  fireEvent.mouseEnter(ring.parentElement!);
  act(() => vi.advanceTimersByTime(1000));
  expect(screen.getByRole('tooltip')).toHaveTextContent('5-hour: 42% · resets');
  expect(screen.getByRole('tooltip')).toHaveTextContent('Weekly: 18% · resets');
  rerender(<UsageRing usage={null} />);
  expect(screen.getByRole('tooltip')).toHaveTextContent(/^No data$/);
  expect(screen.getByLabelText('Usage: no data').querySelector('[data-arc]')).toHaveAttribute('data-arc', '0');
  rerender(<UsageRing usage={{ sevenDay: usage!.sevenDay }} />);
  expect(screen.getByRole('tooltip')).toHaveTextContent('5-hour: no data');
  expect(screen.getByRole('tooltip')).toHaveTextContent('Weekly: 18%');
});
