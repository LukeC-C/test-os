import { useCalendarStore } from '../calendar/calendarStore';
import { useIdeasStore } from '../ideas/ideasStore';
import { useAgentStore } from './agentStore';
import { startMockRuntime } from './runtime';
import './scripted';

afterEach(() => vi.useRealTimers());

it('designer proposes ideas every 45 s and the planner ingests a date fact every 55 s', () => {
  vi.useFakeTimers();
  const stop = startMockRuntime();
  const before = useCalendarStore.getState().events.length;
  vi.advanceTimersByTime(45_000);
  expect(useIdeasStore.getState().proposals.map((p) => p.text)).toContain('Animated glow on open orbs');
  vi.advanceTimersByTime(10_000);
  expect(useCalendarStore.getState().events.length).toBe(before + 1);
  expect(useAgentStore.getState().chats.calendar?.at(-1)?.text).toMatch(/^Added .+ on \d{4}-\d{2}-\d{2}\.$/);
  stop();
});

it('the stylist adds a new find every 70 s and announces it', async () => {
  const { useProductsStore } = await import('../shopping/productsStore');
  vi.useFakeTimers();
  const stop = startMockRuntime();
  vi.advanceTimersByTime(70_000);
  const [item] = useProductsStore.getState().items;
  expect(item.addedBy).toBe('agent');
  expect(useAgentStore.getState().chats.shopping?.at(-1)?.text).toBe(`Found ${item.name} at ${item.store}.`);
  stop();
});
