import { describe, expect, it, vi } from 'vitest';
import { overlayWindowOptions, scaleRect, setRegions } from './overlay';

describe('overlay window', () => {
  it('is a frameless, transparent, unfocusable window over the whole display', () => {
    const o = overlayWindowOptions({ x: 0, y: 0, width: 1920, height: 1080 });
    expect(o).toMatchObject({
      x: 0, y: 0, width: 1920, height: 1080,
      frame: false, transparent: true, focusable: false, skipTaskbar: true, alwaysOnTop: true, title: 'wos-overlay',
    });
  });

  it('takes input only inside the shown overlays, and none when nothing shows', () => {
    const win = { setShape: vi.fn(), setIgnoreMouseEvents: vi.fn() };
    setRegions(win, [{ x: 1, y: 2, width: 3, height: 4 }], 1);
    expect(win.setIgnoreMouseEvents).toHaveBeenLastCalledWith(false);
    expect(win.setShape).toHaveBeenLastCalledWith([{ x: 1, y: 2, width: 3, height: 4 }]);
    setRegions(win, [], 1);
    expect(win.setShape).toHaveBeenLastCalledWith([]);
    expect(win.setIgnoreMouseEvents).toHaveBeenLastCalledWith(true);
  });

  it('scales CSS-pixel regions by the UI scale', () => {
    const win = { setShape: vi.fn(), setIgnoreMouseEvents: vi.fn() };
    setRegions(win, [{ x: 10, y: 10, width: 100, height: 50 }], 1.25);
    expect(win.setShape).toHaveBeenLastCalledWith([{ x: 12, y: 12, width: 126, height: 63 }]);
  });

  it('scaleRect covers the scaled box with whole pixels', () => {
    expect(scaleRect({ x: 10, y: 10, width: 100, height: 50 }, 1.25)).toEqual({ x: 12, y: 12, width: 126, height: 63 });
    expect(scaleRect({ x: 10, y: 20, width: 300, height: 200 }, 1)).toEqual({ x: 10, y: 20, width: 300, height: 200 });
  });
});
