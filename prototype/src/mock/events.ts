import { addDays, type CalendarEvent } from '../calendar/events';
import type { WorkspaceId } from '../config/schema';

type Row = [WorkspaceId, string, number, number?];
const build = (prefix: string, rows: Row[], now: Date): CalendarEvent[] =>
  rows.map(([sourceWs, title, start, end], i) => ({
    id: `${prefix}${i}`,
    title,
    start: addDays(now, start),
    ...(end !== undefined ? { end: addDays(now, end) } : {}),
    sourceWs,
  }));

/** Seed events, in days from today. Work entries carry only a title, date and time. One row repeats another. */
export const mockEvents = (now: Date) =>
  build('ev', [
    ['calendar', 'Plan the week', 0],
    ['work', 'Team sync 10:00', 1],
    ['personal', 'Dentist 15:30', 3],
    ['shopping', 'Jacket delivery', 4],
    ['school', 'Essay draft due', 5],
    ['school', '  essay draft DUE', 5],
    ['work', 'Quarterly review 14:00', 8],
    ['school', 'Calculus midterm', 9],
    ['school', 'Reading week', 14, 18],
  ], now);

/** What the planner "finds" over time, one every 55 s. The last row repeats the first, so dedupe shows. */
export const dateFacts = (now: Date) =>
  build('fact', [
    ['school', 'Lab 3 report due', 2],
    ['work', 'Training day 09:00', 6],
    ['shopping', 'Boots back in stock', 7],
    ['school', 'Final project proposal due', 20],
    ['school', 'Lab 3 report due', 2],
  ], now);
