import { mulberry32 } from '../personal/rng';

export type AgentSpot = { x: number; y: number; floatDelay: number; floatDuration: number };

const X_MIN = 8;
const X_SPAN = 84; // 8–92 %
const Y_MIN = 35;
const Y_SPAN = 40; // 35–75 %
const JITTER = 0.15; // of a slot, each way: neighbours stay more than half a slot apart

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Loose, non-grid spots for a workspace's agent icons, as percentages of the pane.
 * Each agent keeps its own column slot (so icons never overlap) but is nudged
 * sideways and placed at a random height; the float animation gets a random
 * negative delay and duration so the icons drift out of step. Stable per seed.
 */
export function agentSpots(ids: string[], seed: string): AgentSpot[] {
  const rand = mulberry32(hash(seed));
  const n = ids.length;
  return ids.map((_, i) => ({
    x: X_MIN + X_SPAN * ((i + 0.5 + (rand() * 2 - 1) * JITTER) / n),
    y: Y_MIN + Y_SPAN * rand(),
    floatDelay: -rand() * 6,
    floatDuration: 5 + rand() * 3,
  }));
}
