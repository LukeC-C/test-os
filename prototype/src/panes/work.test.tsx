import { render, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { useShellStore } from '../shell/store';

beforeEach(() => {
  useShellStore.setState({ prereqPassed: ['work'] });
  useShellStore.getState().openWorkspace('work');
});

const pane = (kind: string) => document.querySelector(`[data-pane-kind="${kind}"]`) as HTMLElement;

it('switches between Browser and Project tabs', async () => {
  render(<App />);
  await userEvent.click(within(pane('workTabs')).getByRole('button', { name: 'Project' }));
  expect(within(pane('workTabs')).getByRole('tree', { name: 'Project files' })).toBeInTheDocument();
  await userEvent.click(within(pane('workTabs')).getByRole('button', { name: 'Browser' }));
  expect(within(pane('workTabs')).queryByRole('tree')).toBeNull();
});

it('work email is view only', () => {
  render(<App />);
  const email = within(pane('email'));
  expect(email.getByText('View only')).toBeInTheDocument();
  expect(email.queryByRole('button', { name: /compose|reply|send|forward/i })).toBeNull();
  expect(email.getAllByRole('listitem').length).toBeGreaterThan(0);
});
