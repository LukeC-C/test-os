import Tooltip from '../ui/Tooltip';
import './admin.css';
import SampleTag from '../ui/SampleTag';

export interface UsageWindow {
  usedPercentage: number;
  resetsAt: number;
}

/** Claude plan usage, as Claude Code's status line reports it (spec §9.7). null = no data yet. */
export type Usage = { fiveHour?: UsageWindow; sevenDay?: UsageWindow } | null;

const R = 26;
const C = 2 * Math.PI * R;

export function usageLines(usage: Usage): string[] {
  if (!usage) return ['No data'];
  const five = usage.fiveHour;
  const week = usage.sevenDay;
  const time = (t: number) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const day = (t: number) => new Date(t).toLocaleDateString([], { weekday: 'short' });
  return [
    five ? `5-hour: ${Math.round(five.usedPercentage)}% · resets ${time(five.resetsAt)}` : '5-hour: no data',
    week ? `Weekly: ${Math.round(week.usedPercentage)}% · resets ${day(week.resetsAt)}` : 'Weekly: no data',
  ];
}

/** Ring showing the 5-hour window; hover for both windows. */
export default function UsageRing({ usage }: { usage: Usage }) {
  const pct = Math.max(0, Math.min(100, Math.round(usage?.fiveHour?.usedPercentage ?? 0)));
  const known = usage?.fiveHour !== undefined;
  return (
    <>
      <Tooltip text={usageLines(usage).join('\n')}>
        <svg className="usage-ring" viewBox="0 0 64 64" role="img" aria-label={known ? `Usage ${pct}%` : 'Usage: no data'}>
          <circle className="usage-ring__track" cx="32" cy="32" r={R} />
          <circle
            className="usage-ring__arc"
            data-arc={pct}
            cx="32"
            cy="32"
            r={R}
            strokeDasharray={`${(pct / 100) * C} ${C}`}
            transform="rotate(-90 32 32)"
          />
          <text className="usage-ring__label" x="32" y="36" textAnchor="middle">
            {known ? `${pct}%` : '—'}
          </text>
        </svg>
      </Tooltip>
      <SampleTag />
    </>
  );
}
