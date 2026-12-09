import { fireEvent, render, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { useCalendarStore } from '../calendar/calendarStore';
import { useIdeasStore } from '../ideas/ideasStore';
import { useShellStore } from '../shell/store';

const pane = (kind: string) => document.querySelector(`[data-pane-kind="${kind}"]`) as HTMLElement;

it('calendar renders every day of the month and shows an event', () => {
  useShellStore.setState({ prereqPassed: ['calendar'] });
  useShellStore.getState().openWorkspace('calendar');
  render(<App />);
  const now = new Date();
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  expect(pane('calendar').querySelectorAll('[data-day]')).toHaveLength(days);
  expect(within(pane('calendar')).getByText('productivity')).toBeInTheDocument();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const thisMonth = useCalendarStore.getState().events.find((ev) => ev.start.startsWith(month));
  expect(within(pane('calendar')).getAllByText(thisMonth!.title).length).toBeGreaterThan(0);
});

it('ideas: add, cycle status, remove', async () => {
  useShellStore.setState({ prereqPassed: ['design'] });
  useShellStore.getState().openWorkspace('design');
  render(<App />);
  const ideas = within(pane('ideas'));
  // jsdom gives every rect 0×0, so a simulated pointerdown lands on the panel separators and they take focus.
  const input = ideas.getByRole('textbox', { name: 'New idea' });
  input.focus();
  await userEvent.type(input, 'Sharper corners{Enter}', { skipClick: true });
  const row = ideas.getByText('Sharper corners').closest('li')!;
  expect(row).toHaveAttribute('data-color', 'red');
  await userEvent.click(within(row).getByRole('button', { name: /^Status/ }));
  expect(row).toHaveAttribute('data-color', 'yellow');
  await userEvent.click(within(row).getByRole('button', { name: 'Remove Sharper corners' }));
  expect(ideas.queryByText('Sharper corners')).toBeNull();
});

it('ideas: approve a queued agent proposal from the board', () => {
  useShellStore.setState({ prereqPassed: ['design'] });
  useShellStore.getState().openWorkspace('design');
  useIdeasStore.getState().propose({ agentId: 'designer', op: 'add', text: 'Compact top bar' });
  render(<App />);
  const ideas = within(pane('ideas'));
  fireEvent.click(ideas.getByRole('button', { name: 'Approve' }));
  expect(ideas.getByText('Compact top bar').closest('li')).toBeInTheDocument();
});
