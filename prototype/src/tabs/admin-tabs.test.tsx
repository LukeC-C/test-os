import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { useAgentStore } from '../agents/agentStore';
import { useAuthStore } from '../auth/authStore';
import { useShellStore } from '../shell/store';

const openAdmin = () => {
  useShellStore.setState({ prereqPassed: ['admin'] });
  useShellStore.getState().openWorkspace('admin');
  render(<App />);
};

afterEach(() => vi.useRealTimers());

it('terminal filters logs by agent and runs commands', async () => {
  const { log } = useAgentStore.getState();
  log({ at: Date.now(), agentId: 'calculus', workspaceId: 'school', text: 'Reading chapter 6' });
  log({ at: Date.now(), agentId: 'email', workspaceId: 'school', text: 'Two new messages' });
  openAdmin();
  fireEvent.click(screen.getByRole('button', { name: 'Logs and terminal' }));
  const logs = screen.getByRole('log', { name: 'Agent logs' });
  expect(within(logs).getByText(/Two new messages/)).toBeInTheDocument();
  fireEvent.change(screen.getByRole('combobox', { name: 'Filter logs' }), { target: { value: 'calculus' } });
  expect(within(logs).getByText(/Reading chapter 6/)).toBeInTheDocument();
  expect(within(logs).queryByText(/Two new messages/)).toBeNull();
  const cmd = screen.getByRole('textbox', { name: 'Command' });
  cmd.focus();
  await userEvent.type(cmd, 'signout lms{Enter}', { skipClick: true });
  expect(screen.getByText('signed out: lms')).toBeInTheDocument();
  expect(useAuthStore.getState().isSignedIn('lms')).toBe(false);
  await userEvent.type(cmd, 'clear{Enter}', { skipClick: true });
  expect(screen.queryByText('signed out: lms')).toBeNull();
});

it('files button opens the files tab with an expandable tree', () => {
  openAdmin();
  fireEvent.click(screen.getByRole('button', { name: 'Files' }));
  expect(screen.getByRole('tab', { name: 'Files' })).toHaveAttribute('aria-selected', 'true');
  const tree = screen.getByRole('tree', { name: 'Files' });
  expect(within(tree).queryByText('Resume.docx')).toBeNull();
  fireEvent.click(within(tree).getByRole('button', { name: 'Documents' }));
  expect(within(tree).getByText('Resume.docx')).toBeInTheDocument();
  fireEvent.click(within(tree).getByRole('button', { name: 'Notes' }));
  expect(within(tree).getByRole('button', { name: 'calculus' })).toBeInTheDocument();
});

it('admin console chat shows the latest admin reply under the input', () => {
  vi.useFakeTimers();
  openAdmin();
  expect(screen.getByLabelText('Usage 42%')).toBeInTheDocument();
  const input = screen.getByRole('textbox', { name: 'Message admin' });
  fireEvent.change(input, { target: { value: 'status?' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  act(() => vi.advanceTimersByTime(900));
  expect(screen.getByRole('region', { name: 'Latest reply' })).toHaveTextContent('All 12 agents are running.');
  expect(input).toHaveValue('');
});
