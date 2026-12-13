// The overlay window (design §7.5): a transparent, always-on-top window over the display that holds
// everything that floats over web views and native apps. It takes input only inside the boxes of the
// overlays currently shown, so everything else stays clickable.
import type { BrowserWindowConstructorOptions, Rectangle } from 'electron';
import type { Rect } from '../../prototype/src/host/bridge';

export const OVERLAY_NAME = 'wos-overlay';

export function overlayWindowOptions(display: Rectangle): BrowserWindowConstructorOptions {
  return {
    x: display.x,
    y: display.y,
    width: display.width,
    height: display.height,
    title: OVERLAY_NAME,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,
    movable: false,
    focusable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: true,
  };
}

export const LAUNCHER_NAME = 'wos-launcher';
const LAUNCHER = { width: 600, height: 440 };

/**
 * The launcher's window (design §6.8): like the overlay it floats above native apps without bringing the
 * shell forward, but it must take the keyboard. On X11 a window made unfocusable is override-redirect for
 * good (setFocusable can't undo it), so the launcher can't live in the overlay. Hidden until opened.
 */
export function launcherWindowOptions(display: Rectangle): BrowserWindowConstructorOptions {
  return {
    x: display.x + Math.round((display.width - LAUNCHER.width) / 2),
    y: display.y + Math.round(display.height * 0.18),
    ...LAUNCHER,
    title: LAUNCHER_NAME,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
  };
}

/** A CSS-pixel box at `scale`, widened to whole device pixels so nothing is clipped. */
export function scaleRect(r: Rect, scale: number): Rect {
  const x = Math.floor(r.x * scale);
  const y = Math.floor(r.y * scale);
  return { x, y, width: Math.ceil((r.x + r.width) * scale) - x, height: Math.ceil((r.y + r.height) * scale) - y };
}

interface Shapeable {
  setShape(rects: Rect[]): void;
  setIgnoreMouseEvents(ignore: boolean): void;
}

/** Every shape sent, newest last (read by e2e tests through __wos). */
export const overlayShapes: Rect[][] = [];

/** Input goes to the overlay only inside `rects`. An empty shape would make the window whole again, so
 * with nothing shown the window ignores the mouse instead. */
export function setRegions(win: Shapeable, rects: Rect[], scale: number): void {
  const scaled = rects.map((r) => scaleRect(r, scale));
  overlayShapes.push(scaled);
  if (scaled.length === 0) {
    win.setShape([]);
    win.setIgnoreMouseEvents(true);
  } else {
    win.setIgnoreMouseEvents(false);
    win.setShape(scaled);
  }
}
