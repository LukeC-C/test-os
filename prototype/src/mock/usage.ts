import type { Usage } from '../admin/UsageRing';

const HOUR = 3_600_000;

/** Mock plan usage: 42 % of the 5-hour window, 18 % of the week. */
export const mockUsage = (now = Date.now()): Usage => ({
  fiveHour: { usedPercentage: 42, resetsAt: now + 2.5 * HOUR },
  sevenDay: { usedPercentage: 18, resetsAt: now + 4 * 24 * HOUR },
});
