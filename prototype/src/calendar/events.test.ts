import { useAgentStore } from '../agents/agentStore';
import { mergeEvents } from './events';
import { useCalendarStore } from './calendarStore';

const e = (id: string, title: string, start: string) => ({ id, title, start, sourceWs: 'school' as const });

it('dedupes same title same day, keeps different days', () => {
  expect(
    mergeEvents([e('1', 'Essay due', '2026-12-11')], [e('2', '  essay   DUE ', '2026-12-11'), e('3', 'Essay due', '2026-12-12')]).map((x) => x.id),
  ).toEqual(['1', '3']);
});

it('ingest announces new events only', () => {
  const ev = { id: 'x', title: 'Exam', start: '2026-12-15', sourceWs: 'school' as const };
  expect(useCalendarStore.getState().ingest([ev])).toHaveLength(1);
  expect(useCalendarStore.getState().ingest([{ ...ev, id: 'y' }])).toHaveLength(0);
  expect(useAgentStore.getState().chats.calendar?.filter((m) => m.text === 'Added Exam on 2026-12-15.')).toHaveLength(1);
});

it('starts with the mock events already merged (one duplicate dropped)', () => {
  const titles = useCalendarStore.getState().events.map((x) => `${x.title.toLowerCase()}|${x.start}`);
  expect(new Set(titles).size).toBe(titles.length);
});
