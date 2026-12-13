// Sleeping views (design §7.4): a view hidden long enough is closed and comes back where it was when it's
// shown again. Pure rules here; ViewManager applies them.

export interface ViewInfo {
  id: string;
  visible: boolean;
  lastVisibleAt: number;
  keepAwake: boolean;
  audible: boolean;
  capturing: boolean;
  asleep: boolean;
}

const exempt = (v: ViewInfo) => v.visible || v.keepAwake || v.audible || v.capturing;

/**
 * The views to put to sleep: every awake, non-exempt view hidden for at least `sleepAfterMs`, and when
 * memory is low, also the least recently seen of the rest.
 */
export function pickSleepers(views: ViewInfo[], now: number, sleepAfterMs: number, memoryLow: boolean): string[] {
  const candidates = views.filter((v) => !v.asleep && !exempt(v));
  const due = candidates.filter((v) => now - v.lastVisibleAt >= sleepAfterMs);
  const out = due.map((v) => v.id);
  if (memoryLow) {
    const oldest = candidates.filter((v) => !out.includes(v.id)).sort((a, b) => a.lastVisibleAt - b.lastVisibleAt)[0];
    if (oldest) out.push(oldest.id);
  }
  return out;
}
