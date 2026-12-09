import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { useShellStore } from '../shell/store';
import { useAgentStore } from './agentStore';

const openPassed = (ws: 'school' | 'work' | 'shopping') => {
  useShellStore.setState({ prereqPassed: [ws] });
  useShellStore.getState().openWorkspace(ws);
};
const send = (text: string) => {
  const box = screen.getByRole('textbox', { name: 'Message' });
  fireEvent.change(box, { target: { value: text } });
  fireEvent.keyDown(box, { key: 'Enter' });
  act(() => { vi.advanceTimersByTime(900); });
};

afterEach(() => vi.useRealTimers());

it('clicking an agent inserts its mention and focuses the chat input', async () => {
  openPassed('school');
  render(<App />);
  const agents = document.querySelector('[data-pane-kind="agents"]') as HTMLElement;
  await userEvent.click(within(agents).getByRole('button', { name: 'Calculus' }));
  const input = screen.getByRole('textbox', { name: 'Message' });
  expect(input).toHaveValue('@calculus ');
  expect(input).toHaveFocus();
});

it('a mentioned agent replies in the chatbox', () => {
  vi.useFakeTimers();
  openPassed('school');
  render(<App />);
  send('@physics when is the lab?');
  expect(useAgentStore.getState().chats.school?.at(-1)).toMatchObject({ from: 'physics' });
  expect(screen.getByText('Lab 3 moved to Thursday. I updated the Todo list.')).toBeInTheDocument();
});

it('assignment work proposes High; accepting switches and announces', () => {
  vi.useFakeTimers();
  openPassed('school');
  render(<App />);
  send('@calculus start the assignment');
  expect(screen.getByText('This is assignment work. Switch to High effort?')).toBeInTheDocument();
  expect(useAgentStore.getState().effort.calculus).toBe('medium');
  fireEvent.click(screen.getByRole('button', { name: 'Accept' }));
  expect(screen.getByText(/Switching to High effort for assignment work/)).toBeInTheDocument();
  expect(useAgentStore.getState().effort.calculus).toBe('high');
  expect(screen.queryByRole('button', { name: 'Accept' })).toBeNull();
});

it('asking for high switches straight away', () => {
  vi.useFakeTimers();
  openPassed('school');
  render(<App />);
  send('@physics use high effort');
  expect(useAgentStore.getState().effort.physics).toBe('high');
  expect(screen.getByText('Switching to High effort.')).toBeInTheDocument();
});

it('a single-agent workspace answers without a mention', () => {
  vi.useFakeTimers();
  openPassed('shopping');
  render(<App />);
  send('anything new?');
  expect(useAgentStore.getState().chats.shopping?.at(-1)).toMatchObject({ from: 'stylist' });
});

it('work agents leave no trace in storage or logs', () => {
  useAgentStore.getState().postChat('work', 'user', 'secret thing');
  useAgentStore.getState().log({ at: 1, agentId: 'org', workspaceId: 'work', text: 'read policy X' });
  expect(localStorage.getItem('wos.agents') ?? '').not.toMatch(/secret thing/);
  expect(useAgentStore.getState().logs.at(-1)?.text).toBe('[redacted]');
});

it('other workspaces keep their chat across reloads', () => {
  useAgentStore.getState().postChat('school', 'user', 'remember me');
  expect(localStorage.getItem('wos.agents')).toMatch(/remember me/);
});

it('bubbles rotate every 5s', () => {
  vi.useFakeTimers();
  openPassed('school');
  render(<App />);
  const first = screen.getByTestId('bubble-calculus').textContent;
  act(() => { vi.advanceTimersByTime(5000); });
  expect(screen.getByTestId('bubble-calculus').textContent).not.toBe(first);
});

it('home stack shows 4 and "+2 more"', () => {
  for (let i = 1; i <= 6; i++) {
    useAgentStore.getState().notify({ id: `${i}`, workspaceId: 'school', agentId: 'calculus', text: `note ${i}`, at: i });
  }
  render(<App />);
  expect(screen.getAllByRole('button', { name: /^note \d$/ })).toHaveLength(4);
  expect(screen.getByText('+2 more')).toBeInTheDocument();
});

it('clicking a notification opens its workspace and dismisses it', () => {
  useAgentStore.getState().notify({ id: 'n1', workspaceId: 'calendar', agentId: 'planner', text: 'note 1', at: 1 });
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'note 1' }));
  expect(useShellStore.getState().view).toEqual({ kind: 'workspace', id: 'calendar' });
  expect(useAgentStore.getState().notifications).toEqual([]);
});

it('swiping a notification right dismisses it without opening', () => {
  useAgentStore.getState().notify({ id: 'n1', workspaceId: 'calendar', agentId: 'planner', text: 'note 1', at: 1 });
  render(<App />);
  const item = screen.getByRole('button', { name: 'note 1' });
  fireEvent.pointerDown(item, { clientX: 0, pointerId: 1 });
  fireEvent.pointerMove(item, { clientX: 120, pointerId: 1 });
  fireEvent.pointerUp(item, { clientX: 120, pointerId: 1 });
  expect(useAgentStore.getState().notifications).toEqual([]);
  expect(useShellStore.getState().view.kind).toBe('home');
});
