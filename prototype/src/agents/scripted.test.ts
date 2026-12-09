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

it('the stylist never re-adds a find the user removed; it moves on to the next page', async () => {
  const { useProductsStore } = await import('../shopping/productsStore');
  vi.useFakeTimers();
  const stop = startMockRuntime();
  vi.advanceTimersByTime(70_000);
  const [first] = useProductsStore.getState().items;
  useProductsStore.getState().remove(first.id);
  vi.advanceTimersByTime(70_000);
  const urls = useProductsStore.getState().items.map((i) => i.url);
  expect(urls).not.toContain(first.url);
  expect(urls).toHaveLength(1);
  stop();
});

it('a rejected or removed idea is not proposed again, but the user can add it back', () => {
  const ideas = useIdeasStore.getState();
  ideas.propose({ agentId: 'designer', op: 'add', text: 'Animated glow on open orbs' });
  ideas.reject(useIdeasStore.getState().proposals[0].id);
  useIdeasStore.getState().propose({ agentId: 'designer', op: 'add', text: 'animated glow on open orbs' });
  expect(useIdeasStore.getState().proposals).toEqual([]);

  const mini = useIdeasStore.getState().ideas.find((i) => i.text === 'Music overlay mini mode')!;
  useIdeasStore.getState().remove(mini.id);
  useIdeasStore.getState().propose({ agentId: 'designer', op: 'add', text: 'Music overlay mini mode' });
  expect(useIdeasStore.getState().proposals).toEqual([]);
  useIdeasStore.getState().add('Music overlay mini mode');
  expect(useIdeasStore.getState().ideas.map((i) => i.text)).toContain('Music overlay mini mode');
});
