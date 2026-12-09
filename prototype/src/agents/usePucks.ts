import { useCallback, useLayoutEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { clampToBounds, fieldBounds, fling, PUCK, scatterPucks, stepPucks, type Bounds, type Puck } from './pucks';

/** Pointer travel (px) before a press becomes a drag rather than a click. */
const DRAG_PX = 5;
/** A release this long after the last move is a drop, not a fling (ms). */
const FLING_WINDOW = 80;
/** Icon centre sits this far below the top of its element (half the 64 px icon). */
const ICON_HALF = 32;

type Table = { pucks: Puck[]; bounds: Bounds; held: string | null };

/**
 * Runs the agent icons as air-hockey pucks inside `box`: random start spots, a slow drift, bounces off
 * the edges and each other, and drag-to-fling. Positions are written straight to each icon's style every
 * frame, so React does not re-render while they move.
 */
export function usePucks(ids: string[]) {
  const box = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<string, HTMLElement>());
  const table = useRef<Table | null>(null);
  const dragged = useRef(false);
  const key = ids.join('|');

  const paint = useCallback(() => {
    const t = table.current;
    if (!t) return;
    for (const p of t.pucks) {
      const n = nodes.current.get(p.id);
      if (!n) continue;
      n.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -${ICON_HALF}px)`;
      const w = t.bounds.maxX + t.bounds.minX; // box width
      n.dataset.side = p.x < w * 0.2 ? 'start' : p.x > w * 0.8 ? 'end' : 'mid';
      n.dataset.vert = p.y < 64 ? 'below' : 'above'; // no room for a bubble above near the top edge
    }
  }, []);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const opts = reduce ? { ...PUCK, drift: 0 } : PUCK;
    const start = () => {
      const bounds = fieldBounds(el.clientWidth, el.clientHeight);
      if (!bounds) return null;
      return { pucks: scatterPucks(key.split('|'), bounds, opts, Math.random), bounds, held: null };
    };
    table.current = start();
    paint();

    const resize = () => {
      const bounds = fieldBounds(el.clientWidth, el.clientHeight);
      if (!bounds) return;
      if (!table.current) table.current = start();
      else {
        table.current.bounds = bounds;
        clampToBounds(table.current.pucks, bounds);
      }
      paint();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    let raf = 0;
    let last: number | null = null;
    const frame = (now: number) => {
      const t = table.current;
      const dt = last === null ? 0 : Math.min((now - last) / 1000, 1 / 30);
      last = now;
      if (t && dt > 0) {
        stepPucks(t.pucks, dt, t.bounds, opts, t.held, Math.random);
        paint();
      }
      raf = requestAnimationFrame(frame);
    };
    if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame?.(raf);
      ro.disconnect();
      table.current = null;
    };
  }, [key, paint]);

  /** Press on an icon: a small move is still a click; past DRAG_PX the puck follows the pointer and is flung on release. */
  const onPointerDown = useCallback(
    (id: string) => (e: ReactPointerEvent) => {
      if (e.button !== 0) return;
      dragged.current = false;
      const origin = { x: e.clientX, y: e.clientY };
      const rect = box.current?.getBoundingClientRect();
      const t = table.current;
      const p = t?.pucks.find((q) => q.id === id);
      const grab = p && rect ? { dx: p.x - (e.clientX - rect.left), dy: p.y - (e.clientY - rect.top) } : null;
      let lastT = e.timeStamp;
      let vx = 0;
      let vy = 0;

      const move = (ev: PointerEvent) => {
        if (!dragged.current && Math.hypot(ev.clientX - origin.x, ev.clientY - origin.y) < DRAG_PX) return;
        dragged.current = true;
        if (!t || !p || !grab || !rect || table.current !== t) return;
        t.held = id;
        const b = t.bounds;
        const r = box.current?.getBoundingClientRect() ?? rect;
        const x = Math.min(Math.max(ev.clientX - r.left + grab.dx, b.minX), b.maxX);
        const y = Math.min(Math.max(ev.clientY - r.top + grab.dy, b.minY), b.maxY);
        const dt = Math.max((ev.timeStamp - lastT) / 1000, 1e-3);
        // Smoothed pointer velocity: it shoves other pucks while held and becomes the fling on release.
        vx = 0.6 * ((x - p.x) / dt) + 0.4 * vx;
        vy = 0.6 * ((y - p.y) / dt) + 0.4 * vy;
        lastT = ev.timeStamp;
        Object.assign(p, { x, y, vx, vy });
        paint();
      };
      const up = (ev: PointerEvent) => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        if (!t || !p || t.held !== id) return;
        t.held = null;
        const stale = ev.timeStamp - lastT > FLING_WINDOW;
        fling(p, stale ? 0 : vx, stale ? 0 : vy, PUCK.maxSpeed);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    },
    [paint],
  );

  /** For the icon's click handler: true once if the press that caused this click was a drag. */
  const consumeDrag = useCallback(() => {
    const was = dragged.current;
    dragged.current = false;
    return was;
  }, []);

  const bind = useCallback((id: string) => (n: HTMLElement | null) => {
    if (n) nodes.current.set(id, n);
    else nodes.current.delete(id);
  }, []);

  return { box, bind, onPointerDown, consumeDrag, paint };
}
