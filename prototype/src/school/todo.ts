export type DueColor = 'dark-red' | 'light-red' | 'yellow' | 'green';

const startOfDay = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** Whole calendar days from today to the due date (negative = overdue). */
export const daysUntil = (dueAt: number, now: number) => Math.round((startOfDay(dueAt) - startOfDay(now)) / 86_400_000);

/** Spec §9.1: today/overdue dark red, 1–3 days light red, 4–7 yellow, more than a week green. */
export function dueColor(dueAt: number, now: number): DueColor {
  const d = daysUntil(dueAt, now);
  if (d <= 0) return 'dark-red';
  if (d <= 3) return 'light-red';
  if (d <= 7) return 'yellow';
  return 'green';
}

export const sortByDue = <T extends { dueAt: number }>(items: T[]): T[] => [...items].sort((a, b) => a.dueAt - b.dueAt);
