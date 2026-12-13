// Turns raw input events into the shortcut feed (design §6.4). Only what the shortcuts need leaves this
// process: modifier presses, keys pressed while Win is held (Space with Alt), and the wheel while Win is
// held. Every other key is either dropped or named only as "Other": ordinary typing never goes out.
import type { InputEvent } from './evdev';
import type { KeyFeedEvent } from '../../../prototype/src/host/bridge';

const EV_KEY = 1;
const EV_REL = 2;
const REL_WHEEL = 8;

const MODIFIERS: Record<number, string> = { 125: 'Super', 126: 'Super', 29: 'Control', 97: 'Control', 56: 'Alt', 100: 'Alt' };
const KEYS: Record<number, string> = { 31: 'KeyS', 25: 'KeyP', 26: 'BracketLeft', 27: 'BracketRight', 38: 'KeyL', 57: 'Space' };

export class KeyFilter {
  /** Codes of the modifier keys down now (left and right count apart). */
  private mods = new Set<number>();
  /** Codes of other keys whose press went out, so their release does too. */
  private sent = new Set<number>();

  private held(token: string): boolean {
    for (const c of this.mods) if (MODIFIERS[c] === token) return true;
    return false;
  }

  onEvent(e: InputEvent): KeyFeedEvent[] {
    if (e.type === EV_REL) {
      if (e.code === REL_WHEEL && e.value !== 0 && this.held('Super')) return [{ kind: 'wheel', deltaY: -e.value * 100 }];
      return [];
    }
    if (e.type !== EV_KEY || e.value === 2) return []; // 2: auto-repeat

    const mod = MODIFIERS[e.code];
    if (mod) {
      const was = this.held(mod);
      if (e.value === 1) this.mods.add(e.code);
      else this.mods.delete(e.code);
      const now = this.held(mod);
      return was === now ? [] : [{ kind: now ? 'down' : 'up', token: mod }];
    }

    const token = KEYS[e.code] ?? 'Other';
    if (e.value === 0) {
      if (!this.sent.delete(e.code)) return [];
      return [{ kind: 'up', token }];
    }
    if (this.held('Super') || (token === 'Space' && this.held('Alt'))) {
      this.sent.add(e.code);
      return [{ kind: 'down', token }];
    }
    return [];
  }
}
