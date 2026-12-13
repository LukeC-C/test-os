import { createShortcutEngine } from './shortcutEngine';

let home = true;
const mk = () => createShortcutEngine({ dialHoldMs: 200, volumeStep: 5, isHome: () => home });
afterEach(() => { home = true; });

it('Ctrl+Super tap goes home', () => {
  const e = mk();
  e.keyDown('Control', 0); e.keyDown('Super', 10);
  expect(e.keyUp('Super', 100)).toEqual([{ type: 'goHome' }]);
  expect(e.keyUp('Control', 120)).toEqual([]);
});

it('Super first then Ctrl also goes home', () => {
  const e = mk();
  e.keyDown('Super', 0); e.keyDown('Control', 10);
  expect(e.keyUp('Control', 50)).toEqual([{ type: 'goHome' }]);
});

it('wheel during Ctrl+Super changes volume and cancels home', () => {
  const e = mk();
  e.keyDown('Control', 0); e.keyDown('Super', 0);
  expect(e.wheel(-100, 10)).toEqual([{ type: 'volume', delta: 5 }]);
  expect(e.wheel(100, 20)).toEqual([{ type: 'volume', delta: -5 }]);
  expect(e.keyUp('Super', 30)).toEqual([]);
});

it('wheel without both modifiers does nothing', () => {
  const e = mk();
  e.keyDown('Super', 0);
  expect(e.wheel(-1, 1)).toEqual([]);
});

it('Ctrl+Super+L opens the lock menu only', () => {
  const e = mk();
  e.keyDown('Control', 0); e.keyDown('Super', 0);
  expect(e.keyDown('KeyL', 5)).toEqual([{ type: 'lockMenu' }]);
  expect(e.keyUp('Super', 9)).toEqual([]);
});

it('holding Super on Home opens the dial once after 200ms', () => {
  const e = mk();
  e.keyDown('Super', 0);
  expect(e.tick(150)).toEqual([]);
  expect(e.tick(200)).toEqual([{ type: 'dialOpen' }]);
  expect(e.tick(300)).toEqual([]);
  expect(e.keyUp('Super', 400)).toEqual([{ type: 'dialRelease' }]);
});

it('no dial away from Home', () => {
  home = false;
  const e = mk();
  e.keyDown('Super', 0);
  expect(e.tick(500)).toEqual([]);
});

it('no dial while Ctrl is held', () => {
  const e = mk();
  e.keyDown('Control', 0); e.keyDown('Super', 0);
  expect(e.tick(500)).toEqual([]);
});

it('another key cancels an open dial', () => {
  const e = mk();
  e.keyDown('Super', 0); e.tick(250);
  expect(e.keyDown('KeyA', 260)).toEqual([{ type: 'dialCancel' }]);
  expect(e.keyUp('Super', 300)).toEqual([]);
});

it('another key during the hold stops the dial from opening', () => {
  const e = mk();
  e.keyDown('Super', 0); e.keyDown('KeyA', 50);
  expect(e.tick(500)).toEqual([]);
  expect(e.keyUp('Super', 600)).toEqual([]);
});

it('Super+S toggles music and suppresses the dial', () => {
  const e = mk();
  e.keyDown('Super', 0);
  expect(e.keyDown('KeyS', 50)).toEqual([{ type: 'toggleMusic' }]);
  expect(e.tick(400)).toEqual([]);
});

it.each([['KeyP', 'playPause'], ['BracketLeft', 'prevTrack'], ['BracketRight', 'nextTrack']])('Super+%s → %s', (code, type) => {
  const e = mk();
  e.keyDown('Super', 0);
  expect(e.keyDown(code, 10)).toEqual([{ type }]);
});

it('key repeat of Super does not restart the hold', () => {
  const e = mk();
  e.keyDown('Super', 0); e.keyDown('Super', 150);
  expect(e.tick(200)).toEqual([{ type: 'dialOpen' }]);
});

it('reset clears a held Super (Review Focus 2)', () => {
  const e = mk();
  e.keyDown('Super', 0); e.reset();
  expect(e.superDown()).toBe(false);
  expect(e.tick(500)).toEqual([]);
  expect(e.keyUp('Super', 600)).toEqual([]);
});

it('Alt+Space opens the launcher', () => {
  const e = mk();
  e.keyDown('Alt', 0);
  expect(e.keyDown('Space', 5)).toEqual([{ type: 'launcher' }]);
});

it('Space alone, or with Super, is not the launcher', () => {
  const e = mk();
  expect(e.keyDown('Space', 0)).toEqual([]);
  e.keyUp('Space', 1);
  e.keyDown('Super', 2);
  e.keyDown('Alt', 3);
  expect(e.keyDown('Space', 4)).toEqual([]);
});
