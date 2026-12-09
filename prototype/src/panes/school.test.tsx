import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { useAgentStore } from '../agents/agentStore';
import { useTodoStore } from '../school/todoStore';
import { useShellStore } from '../shell/store';

beforeEach(() => {
  useShellStore.setState({ prereqPassed: ['school'] });
  useShellStore.getState().openWorkspace('school');
});
afterEach(() => vi.useRealTimers());

const pane = (kind: string) => document.querySelector(`[data-pane-kind="${kind}"]`) as HTMLElement;

it('todo rows are sorted by due date and carry colors', () => {
  render(<App />);
  const rows = within(pane('todo')).getAllByRole('listitem');
  expect(rows.length).toBeGreaterThan(3);
  rows.forEach((r) => expect(r.getAttribute('data-color')).toMatch(/^(dark-red|light-red|yellow|green)$/));
  const due = rows.map((r) => Number(r.getAttribute('data-due')));
  expect(due).toEqual([...due].sort((a, b) => a - b));
});

it('the AI flag is on by default, toggles off and persists', async () => {
  render(<App />);
  const item = useTodoStore.getState().items[0];
  const toggle = screen.getByRole('button', { name: `AI allowed: ${item.title}` });
  expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-pressed', 'false');
  const saved = JSON.parse(localStorage.getItem('wos.todos')!).state.items;
  expect(saved.find((i: { id: string }) => i.id === item.id).aiAllowed).toBe(false);
});

it('clicking a class note opens a note editor tab', async () => {
  render(<App />);
  await userEvent.click(within(pane('notes')).getByRole('button', { name: 'Calculus' }));
  expect(screen.getByRole('tab', { name: 'Calculus' })).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByRole('button', { name: 'Export' })).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: 'Agent notes' })).toBeInTheDocument();
});

it('the note editor creates and edits a note', async () => {
  render(<App />);
  await userEvent.click(within(pane('notes')).getByRole('button', { name: 'Physics' }));
  await userEvent.click(screen.getByRole('button', { name: 'New note' }));
  await userEvent.type(screen.getByRole('textbox', { name: 'Note title' }), ' A');
  expect(screen.getByRole('button', { name: /Untitled A/ })).toBeInTheDocument();
});

it('agents refuse work on an item whose AI flag is off', () => {
  vi.useFakeTimers();
  render(<App />);
  const item = useTodoStore.getState().items.find((i) => i.classId === 'calculus')!;
  useTodoStore.getState().toggleAi(item.id);
  const box = screen.getByRole('textbox', { name: 'Message' });
  fireEvent.change(box, { target: { value: `@calculus start the assignment ${item.title}` } });
  fireEvent.keyDown(box, { key: 'Enter' });
  act(() => { vi.advanceTimersByTime(900); });
  expect(useAgentStore.getState().chats.school?.at(-1)?.text).toMatch(/^AI isn't allowed on/);
  expect(screen.queryByRole('button', { name: 'Accept' })).toBeNull();
  expect(useAgentStore.getState().effort.calculus).toBe('medium');
});

it('email popup appears bottom-right and can be dismissed', async () => {
  render(<App />);
  act(() => {
    useAgentStore.getState().pushPopup({ id: 'p1', workspaceId: 'school', agentId: 'email', text: 'Registrar: timetable posted', at: 1 });
  });
  expect(screen.getByText('Registrar: timetable posted')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Dismiss popup' }));
  expect(screen.queryByText('Registrar: timetable posted')).toBeNull();
});

it('the browser pane is a placeholder until Electron', () => {
  render(<App />);
  expect(within(pane('browser')).getByText('Live web view arrives with the Electron shell (Phase 2)')).toBeInTheDocument();
});
