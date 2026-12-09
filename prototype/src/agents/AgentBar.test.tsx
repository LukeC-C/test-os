import { fireEvent, render, screen } from '@testing-library/react';
import AgentBar from './AgentBar';
import { useAgentStore } from './agentStore';

// jsdom has no layout: give the agent box a real size so the table exists.
const W = 800;
const H = 300;
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('agent-bar') ? W : 0;
  });
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('agent-bar') ? H : 0;
  });
});
afterEach(() => vi.restoreAllMocks());

const spot = (name: string) => {
  const el = screen.getByRole('button', { name }).closest('.agent') as HTMLElement;
  const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(el.style.transform);
  expect(m).not.toBeNull();
  return { x: Number(m![1]), y: Number(m![2]) };
};
const names = ['Calculus', 'Physics', 'Programming', 'Writing', 'Statistics', 'Records', 'Email'];

it('agents start at random spots inside their box', () => {
  render(<AgentBar workspaceId="school" paneId="agents" />);
  const spots = names.map(spot);
  for (const p of spots) {
    expect(p.x).toBeGreaterThanOrEqual(48);
    expect(p.x).toBeLessThanOrEqual(W - 48);
    expect(p.y).toBeGreaterThanOrEqual(36);
    expect(p.y).toBeLessThanOrEqual(H - 56);
  }
  expect(new Set(spots.map((p) => Math.round(p.y))).size).toBeGreaterThan(1);
});

it('dragging an agent carries it with the pointer and does not address it', () => {
  render(<AgentBar workspaceId="school" paneId="agents" />);
  const icon = screen.getByRole('button', { name: 'Calculus' });
  const start = spot('Calculus');
  fireEvent.pointerDown(icon, { button: 0, pointerId: 1, clientX: start.x, clientY: start.y });
  fireEvent.pointerMove(window, { pointerId: 1, clientX: 400, clientY: 150 });
  expect(spot('Calculus')).toEqual({ x: 400, y: 150 });
  fireEvent.pointerUp(window, { pointerId: 1, clientX: 400, clientY: 150 });
  fireEvent.click(icon, { detail: 1 });
  expect(useAgentStore.getState().drafts.school ?? '').toBe('');
});

it('a click without a drag still addresses the agent', () => {
  render(<AgentBar workspaceId="school" paneId="agents" />);
  const icon = screen.getByRole('button', { name: 'Physics' });
  const start = spot('Physics');
  fireEvent.pointerDown(icon, { button: 0, pointerId: 1, clientX: start.x, clientY: start.y });
  fireEvent.pointerMove(window, { pointerId: 1, clientX: start.x + 2, clientY: start.y + 1 });
  fireEvent.pointerUp(window, { pointerId: 1, clientX: start.x + 2, clientY: start.y + 1 });
  fireEvent.click(icon, { detail: 1 });
  expect(useAgentStore.getState().drafts.school).toBe('@physics ');
});
