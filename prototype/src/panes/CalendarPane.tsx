import { addDays, isoDay, type CalendarEvent } from '../calendar/events';
import { useCalendarStore } from '../calendar/calendarStore';
import { useConfig } from '../config/configStore';
import type { PaneProps } from '../workspace/registry';
import './calendar.css';
import SampleTag from '../ui/SampleTag';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Calendar month view (spec §9.6): one cell per day, dots for single days, bars for spans. */
export default function CalendarPane(_: PaneProps) {
  const events = useCalendarStore((s) => s.events);
  const workspaces = useConfig().workspaces;
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const first = new Date(y, m, 1);
  const days = new Date(y, m + 1, 0).getDate();
  const today = isoDay(now);
  const isSpan = (e: CalendarEvent) => !!e.end && e.end > e.start;
  const sources = [...new Set(events.map((e) => e.sourceWs))];

  return (
    <div className="pane-body cal">
      <h3 className="pane-title">
        <span>productivity</span>
        <SampleTag />
        <span className="badge">{first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
      </h3>
      <div className="cal__grid">
        {WEEKDAYS.map((w) => (
          <span key={w} className="cal__weekday" aria-hidden="true">
            {w}
          </span>
        ))}
        {Array.from({ length: first.getDay() }, (_, i) => (
          <span key={`pad${i}`} className="cal__pad" aria-hidden="true" />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const iso = addDays(first, i);
          const rowStart = (first.getDay() + i) % 7 === 0;
          const spans = events.filter((e) => isSpan(e) && e.start <= iso && iso <= e.end!);
          const singles = events.filter((e) => !isSpan(e) && e.start === iso);
          return (
            <div key={iso} className="cal__day" data-day={iso} data-today={iso === today || undefined}>
              <span className="cal__num">{i + 1}</span>
              {spans.map((e) => {
                const labelled = iso === e.start || i === 0 || rowStart;
                return (
                  <span
                    key={e.id}
                    className="cal__bar"
                    data-ws={e.sourceWs}
                    data-pos={iso === e.start ? 'start' : iso === e.end ? 'end' : 'mid'}
                    aria-hidden={labelled ? undefined : true}
                  >
                    {labelled ? e.title : ' '}
                  </span>
                );
              })}
              {singles.map((e) => (
                <span key={e.id} className="cal__event">
                  <span className="cal__dot" data-ws={e.sourceWs} aria-hidden="true" />
                  <span className="cal__title">{e.title}</span>
                </span>
              ))}
            </div>
          );
        })}
        {Array.from({ length: (7 - ((first.getDay() + days) % 7)) % 7 }, (_, i) => (
          <span key={`tail${i}`} className="cal__pad" aria-hidden="true" />
        ))}
      </div>
      <div className="cal__legend">
        {sources.map((s) => (
          <span key={s} className="cal__source">
            <span className="cal__dot" data-ws={s} aria-hidden="true" />
            {workspaces[s]?.name ?? s}
          </span>
        ))}
      </div>
    </div>
  );
}
