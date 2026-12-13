/**
 * Pure keyboard state machine for the global shortcuts (spec §6.1, §6.4).
 * Tokens: 'Control', 'Super', or a KeyboardEvent.code for anything else.
 */
export type Token = 'Control' | 'Super' | 'Alt' | (string & {});

export type ShortcutAction =
  | { type: 'goHome' }
  | { type: 'dialOpen' }
  | { type: 'dialRelease' }
  | { type: 'dialCancel' }
  | { type: 'lockMenu' }
  | { type: 'toggleMusic' }
  | { type: 'playPause' }
  | { type: 'prevTrack' }
  | { type: 'nextTrack' }
  | { type: 'volume'; delta: number }
  | { type: 'launcher' };

export interface ShortcutEngine {
  keyDown(t: Token, now: number): ShortcutAction[];
  keyUp(t: Token, now: number): ShortcutAction[];
  wheel(deltaY: number, now: number): ShortcutAction[];
  tick(now: number): ShortcutAction[];
  reset(): void;
  superDown(): boolean;
}

const MUSIC: Record<string, ShortcutAction> = {
  KeyS: { type: 'toggleMusic' },
  KeyP: { type: 'playPause' },
  BracketLeft: { type: 'prevTrack' },
  BracketRight: { type: 'nextTrack' },
};

type DialState = 'idle' | 'open' | 'cancelled' | 'suppressed';

export function createShortcutEngine(opts: {
  dialHoldMs: number;
  volumeStep: number;
  isHome: () => boolean;
}): ShortcutEngine {
  const held = new Set<Token>();
  let chordArmed = false; // Ctrl+Super down with nothing else since
  let superSince: number | null = null;
  let dial: DialState = 'idle';

  const both = () => held.has('Control') && held.has('Super');

  function reset() {
    held.clear();
    chordArmed = false;
    superSince = null;
    dial = 'idle';
  }

  function keyDown(t: Token, now: number): ShortcutAction[] {
    if (held.has(t)) return []; // auto-repeat
    held.add(t);

    if (t === 'Super' || t === 'Control') {
      const out: ShortcutAction[] = [];
      if (t === 'Super') {
        superSince = now;
        dial = held.has('Control') ? 'suppressed' : 'idle';
      } else if (held.has('Super')) {
        if (dial === 'open') {
          dial = 'cancelled';
          out.push({ type: 'dialCancel' });
        } else {
          dial = 'suppressed';
        }
      }
      chordArmed = both() && out.length === 0;
      return out;
    }

    if (t === 'Space' && held.has('Alt') && !held.has('Super') && !held.has('Control')) return [{ type: 'launcher' }];
    if (both()) {
      chordArmed = false;
      return t === 'KeyL' ? [{ type: 'lockMenu' }] : [];
    }
    if (held.has('Super')) {
      if (dial === 'open') {
        dial = 'cancelled';
        return [{ type: 'dialCancel' }];
      }
      dial = 'suppressed';
      const action = MUSIC[t];
      return action ? [action] : [];
    }
    return [];
  }

  function keyUp(t: Token): ShortcutAction[] {
    if (!held.has(t)) return [];
    const out: ShortcutAction[] = [];
    if ((t === 'Super' || t === 'Control') && both() && chordArmed) out.push({ type: 'goHome' });
    if (t === 'Super' || t === 'Control') chordArmed = false;
    held.delete(t);
    if (t === 'Super') {
      if (dial === 'open') out.push({ type: 'dialRelease' });
      dial = 'idle';
      superSince = null;
    }
    return out;
  }

  function wheel(deltaY: number): ShortcutAction[] {
    if (!both()) return [];
    chordArmed = false;
    return [{ type: 'volume', delta: deltaY < 0 ? opts.volumeStep : -opts.volumeStep }];
  }

  function tick(now: number): ShortcutAction[] {
    if (
      dial === 'idle' &&
      superSince !== null &&
      held.has('Super') &&
      !held.has('Control') &&
      now - superSince >= opts.dialHoldMs &&
      opts.isHome()
    ) {
      dial = 'open';
      return [{ type: 'dialOpen' }];
    }
    return [];
  }

  return { keyDown, keyUp, wheel, tick, reset, superDown: () => held.has('Super') };
}
