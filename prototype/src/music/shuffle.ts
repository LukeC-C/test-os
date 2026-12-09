export type ShuffleMode = 'off' | 'shuffle' | 'repeat-context' | 'repeat-track';

const ORDER: ShuffleMode[] = ['off', 'shuffle', 'repeat-context', 'repeat-track'];

export const SHUFFLE_LABEL: Record<ShuffleMode, string> = {
  off: 'Shuffle off',
  shuffle: 'Shuffle on',
  'repeat-context': 'Repeat playlist',
  'repeat-track': 'Repeat track',
};

/** Scrolling the cover steps through: off → shuffle → repeat playlist → repeat track (spec §6.5). */
export function cycleShuffle(m: ShuffleMode, dir: 1 | -1): ShuffleMode {
  return ORDER[(ORDER.indexOf(m) + dir + ORDER.length) % ORDER.length];
}
