import type { WorkspaceId } from '../config/schema';

/** One calendar entry. Dates are local calendar days, YYYY-MM-DD; `end` makes it a multi-day bar. */
export interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end?: string;
  sourceWs: WorkspaceId;
}

/** Local calendar day of `d` as YYYY-MM-DD (not UTC). */
export function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** The local day `n` days after `from`. */
export function addDays(from: Date, n: number): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + n);
  return isoDay(d);
}

const key = (e: CalendarEvent) => `${e.title.trim().toLowerCase().replace(/\s+/g, ' ')}|${e.start}`;

/** Spec §9.6: the same title on the same day is one event; the first one seen is kept. */
export function mergeEvents(existing: CalendarEvent[], incoming: CalendarEvent[]): CalendarEvent[] {
  const seen = new Set<string>();
  const out: CalendarEvent[] = [];
  for (const e of [...existing, ...incoming]) {
    const k = key(e);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(e);
  }
  return out;
}
