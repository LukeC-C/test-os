import { useLayoutEffect, type RefObject } from 'react';
import type { Rect, WosBridge } from './bridge';
import { getHost } from './useHost';

// The overlay window takes input only inside these boxes (design §7.5). Each shown overlay registers
// its element; the union goes to the shell on every change.
type Measure = () => Rect;
const entries = new Set<Measure>();
let lastHost: WosBridge | null = null;
let lastKey = '';

const toRect = (r: DOMRect): Rect => {
  const x = Math.floor(r.left);
  const y = Math.floor(r.top);
  return { x, y, width: Math.ceil(r.right) - x, height: Math.ceil(r.bottom) - y };
};

/** The boxes of every overlay currently shown, in CSS pixels. Empty boxes don't count. */
export function collectRegions(): Rect[] {
  return [...entries].map((m) => m()).filter((r) => r.width > 0 && r.height > 0);
}

/** Sends the regions to the shell if they changed since the last send. */
export function sendRegions(): void {
  const host = getHost();
  if (!host) return;
  const rects = collectRegions();
  const key = JSON.stringify(rects);
  if (host === lastHost && key === lastKey) return;
  lastHost = host;
  lastKey = key;
  host.overlay.setRegions(rects);
}

/** Registers `ref`'s box as an input region while `active` (an overlay that is on screen). */
export function useOverlayRegion(ref: RefObject<HTMLElement | null>, active = true): void {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!active || !el || !getHost()) return;
    const measure: Measure = () => toRect(el.getBoundingClientRect());
    entries.add(measure);
    sendRegions();
    const view = (el.ownerDocument.defaultView ?? window) as Window & typeof globalThis;
    const ro = new (view.ResizeObserver ?? ResizeObserver)(() => sendRegions());
    ro.observe(el);
    // A slide-in moves the box without resizing it: measure again once it lands.
    el.addEventListener('transitionend', sendRegions);
    view.addEventListener('resize', sendRegions);
    return () => {
      entries.delete(measure);
      ro.disconnect();
      el.removeEventListener('transitionend', sendRegions);
      view.removeEventListener('resize', sendRegions);
      sendRegions();
    };
  }, [active, ref]);
}
