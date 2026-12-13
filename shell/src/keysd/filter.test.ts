import { KeyFilter } from './filter';

const key = (code: number, value: number) => ({ type: 1, code, value });
const wheel = (value: number) => ({ type: 2, code: 8, value });
const run = (f: KeyFilter, events: { type: number; code: number; value: number }[]) => events.flatMap((e) => f.onEvent(e));

it('forwards keys while Super is held', () => {
  expect(run(new KeyFilter(), [key(125, 1), key(31, 1)])).toEqual([
    { kind: 'down', token: 'Super' },
    { kind: 'down', token: 'KeyS' },
  ]);
});

it('drops ordinary typing', () => {
  expect(run(new KeyFilter(), [key(31, 1), key(31, 0), key(30, 1)])).toEqual([]);
});

it('forwards Space while Alt is held, and nothing else', () => {
  expect(run(new KeyFilter(), [key(56, 1), key(57, 1), key(31, 1)])).toEqual([
    { kind: 'down', token: 'Alt' },
    { kind: 'down', token: 'Space' },
  ]);
});

it('maps both sides of each modifier and the music keys', () => {
  const out = run(new KeyFilter(), [key(126, 1), key(97, 1), key(100, 1), key(25, 1), key(26, 1), key(27, 1), key(38, 1), key(44, 1)]);
  expect(out.map((e) => (e.kind === 'down' ? e.token : e.kind))).toEqual([
    'Super', 'Control', 'Alt', 'KeyP', 'BracketLeft', 'BracketRight', 'KeyL', 'Other',
  ]);
});

it('turns the wheel into a feed event only while Super is held', () => {
  expect(run(new KeyFilter(), [wheel(1)])).toEqual([]);
  expect(run(new KeyFilter(), [key(125, 1), wheel(1), { type: 2, code: 11, value: 120 }])).toEqual([
    { kind: 'down', token: 'Super' },
    { kind: 'wheel', deltaY: -100 },
  ]);
});

it('drops auto-repeat', () => {
  expect(run(new KeyFilter(), [key(125, 1), key(125, 2), key(31, 1), key(31, 2)])).toEqual([
    { kind: 'down', token: 'Super' },
    { kind: 'down', token: 'KeyS' },
  ]);
});

it("sends a key's release once its press went out, even after Super is up", () => {
  expect(run(new KeyFilter(), [key(125, 1), key(31, 1), key(125, 0), key(31, 0)])).toEqual([
    { kind: 'down', token: 'Super' },
    { kind: 'down', token: 'KeyS' },
    { kind: 'up', token: 'Super' },
    { kind: 'up', token: 'KeyS' },
  ]);
});

it('holds a modifier until both of its keys are up', () => {
  expect(run(new KeyFilter(), [key(29, 1), key(97, 1), key(29, 0), key(97, 0)])).toEqual([
    { kind: 'down', token: 'Control' },
    { kind: 'up', token: 'Control' },
  ]);
});
